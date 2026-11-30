"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { storeUpload, removeFile, syncMainPhoto } from "@/lib/photos";
import { recomputeSoon } from "@/lib/matching";
import { z } from "zod";
import { q, one, audit, mediaCenterId, pool } from "@/lib/db";
import { createSession, destroySession, checkPassword, hashPassword, requireStaff, requireMember, isStaff } from "@/lib/auth";
import { newCode } from "@/lib/profiles";
import { normalizePhone, sendSms, rateLimit } from "@/lib/sms";
import { clientIp } from "@/lib/ip";
import { randomInt } from "node:crypto";
import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";

export type FormState = { error?: string; ok?: string; step?: string; phone?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;

/* ---------- auth ---------- */
type UserRow = { id: number; name: string; role: "admin" | "member" | "staff" | "super_admin"; password_hash: string; active: boolean };

async function findUser(identifier: string) {
  const phone = normalizePhone(identifier);
  if (phone && !identifier.includes("@")) {
    return one<UserRow>("select id, name, role, password_hash, active from users where phone=$1 order by (role='member') limit 1", [phone]);
  }
  return one<UserRow>("select id, name, role, password_hash, active from users where email=$1", [identifier]);
}

export async function loginAction(_: FormState, f: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 20, 900))) return { error: "Too many attempts. Please wait 15 minutes." };
  const u = await findUser(str(f, "email"));
  if (!u || !u.active || !(await checkPassword(u.password_hash, str(f, "password")))) return { error: "Wrong email or password." };
  await createSession({ uid: u.id, role: u.role, name: u.name });
  const staff = isStaff({ uid: u.id, role: u.role, name: u.name });
  if (f.get("area") === "admin" && !staff) { await destroySession(); return { error: "This account has no admin access." }; }
  redirect(staff ? "/admin" : "/dashboard");
}

/* ---------- phone OTP ---------- */
export async function requestOtpAction(_: FormState, f: FormData): Promise<FormState> {
  const purpose = str(f, "purpose") === "reset" ? "reset" : "login";
  const phone = normalizePhone(str(f, "phone"));
  if (!phone) return { error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)." };
  const ip = await clientIp();
  if (!(await rateLimit(`otp:p:${phone}`, 3, 600)) || !(await rateLimit(`otp:ip:${ip}`, 10, 3600)))
    return { error: "Too many codes requested. Please try again later." };
  const u = await one<{ id: number; active: boolean }>("select id, active from users where phone=$1 order by (role='member') limit 1", [phone]);
  if (u?.active) {
    const code = String(randomInt(100000, 1000000));
    await q("update otp_codes set used = true where phone=$1 and purpose=$2 and not used", [phone, purpose]);
    await q("insert into otp_codes(phone, purpose, code_hash, expires_at) values ($1,$2,$3, now() + interval '10 minutes')", [phone, purpose, await argonHash(code)]);
    await sendSms(phone, `ARGG Marriage Media code: ${code}. Valid 10 minutes. Do not share it.`);
  }
  // Same response whether or not the number is registered (no account enumeration).
  return { step: "code", phone, ok: "If this number is registered, a code has been sent." };
}

async function consumeOtp(phone: string, purpose: "login" | "reset", code: string) {
  const o = await one<{ id: number; code_hash: string; attempts: number }>(
    "select id, code_hash, attempts from otp_codes where phone=$1 and purpose=$2 and not used and expires_at > now() order by created_at desc limit 1", [phone, purpose]);
  if (!o || o.attempts >= 5) return false;
  const ok = /^\d{6}$/.test(code) && (await argonVerify(o.code_hash, code).catch(() => false));
  await q(ok ? "update otp_codes set used = true where id=$1" : "update otp_codes set attempts = attempts + 1 where id=$1", [o.id]);
  return ok;
}

export async function verifyOtpLoginAction(_: FormState, f: FormData): Promise<FormState> {
  const phone = normalizePhone(str(f, "phone"));
  if (!phone) return { error: "Invalid number." };
  if (!(await consumeOtp(phone, "login", str(f, "code")))) return { step: "code", phone, error: "Wrong or expired code." };
  const u = await one<UserRow>("select id, name, role, password_hash, active from users where phone=$1 order by (role='member') limit 1", [phone]);
  if (!u?.active) return { error: "Account not found." };
  await createSession({ uid: u.id, role: u.role, name: u.name });
  await audit(u.id, "login_otp", "user", u.id);
  redirect(isStaff({ uid: u.id, role: u.role, name: u.name }) ? "/admin" : "/dashboard");
}

export async function resetPasswordAction(_: FormState, f: FormData): Promise<FormState> {
  const phone = normalizePhone(str(f, "phone"));
  const pass = str(f, "password");
  if (!phone) return { error: "Invalid number." };
  if (pass.length < 8) return { step: "code", phone, error: "Password must be at least 8 characters." };
  if (!(await consumeOtp(phone, "reset", str(f, "code")))) return { step: "code", phone, error: "Wrong or expired code." };
  const u = await one<{ id: number }>("update users set password_hash=$1 where id = (select id from users where phone=$2 order by (role='member') limit 1) returning id", [await hashPassword(pass), phone]);
  if (!u) return { error: "Account not found." };
  await audit(u.id, "password_reset", "user", u.id);
  return { step: "done", ok: "Password changed. You can now log in." };
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

/* ---------- profile fields ---------- */
const profileSchema = z.object({
  full_name: z.string().min(2, "Name is required"),
  gender: z.enum(["male", "female"]),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth is required"),
  height_cm: z.coerce.number().int().min(120).max(220).nullable(),
  marital_status: z.string().min(1),
  religion: z.string().min(1),
  district: z.string().nullable(),
  country: z.string().min(1),
  education: z.string().nullable(),
  profession: z.string().nullable(),
  income_range: z.string().nullable(),
  family_type: z.string().nullable(),
  father_occupation: z.string().nullable(),
  siblings: z.string().nullable(),
  about: z.string().max(2000).nullable(),
  partner_expectation: z.string().max(2000).nullable(),
  posted_by: z.string().min(1),
  contact_phone: z.string().min(6, "Phone is required"),
  contact_email: z.string().email().nullable().or(z.literal(null)),
});

function readProfile(f: FormData) {
  const h = str(f, "height_cm");
  return profileSchema.safeParse({
    full_name: str(f, "full_name"), gender: str(f, "gender"), dob: str(f, "dob"),
    height_cm: h ? h : null, marital_status: str(f, "marital_status"), religion: str(f, "religion"),
    district: opt(f, "district"), country: str(f, "country") || "Bangladesh", education: opt(f, "education"),
    profession: opt(f, "profession"), income_range: opt(f, "income_range"), family_type: opt(f, "family_type"),
    father_occupation: opt(f, "father_occupation"), siblings: opt(f, "siblings"), about: opt(f, "about"),
    partner_expectation: opt(f, "partner_expectation"), posted_by: str(f, "posted_by") || "self",
    contact_phone: str(f, "contact_phone"), contact_email: opt(f, "contact_email"),
  });
}

const COLS = ["full_name", "gender", "dob", "height_cm", "marital_status", "religion", "district", "country", "education", "profession", "income_range", "family_type", "father_occupation", "siblings", "about", "partner_expectation", "posted_by", "contact_phone", "contact_email"] as const;


async function savePhoto(code: string, file: File | null) {
  if (!file || file.size === 0) return null;
  return storeUpload(code, file);
}

/* ---------- member registration ---------- */
export async function registerAction(_: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email") || null, password = str(f, "password");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (f.get("consent") !== "on") return { error: "Please accept the terms and privacy policy." };
  const ip = await clientIp();
  if (!(await rateLimit(`register:${ip}`, 5, 3600))) return { error: "Too many registrations from this network. Please try later." };
  const p = readProfile(f);
  if (!p.success) return { error: p.error.issues[0].message };
  const phone = normalizePhone(p.data.contact_phone);
  if (!phone) return { error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)." };
  p.data.contact_phone = phone;
  if (email && await one("select 1 from users where email=$1", [email])) return { error: "An account with this email already exists." };
  if (await one("select 1 from users where phone=$1", [phone])) return { error: "An account with this mobile number already exists. Please log in." };
  const mc = await mediaCenterId();
  const code = newCode();
  const client = await pool.connect();
  let uid: number;
  try {
    await client.query("begin");
    uid = (await client.query("insert into users(media_center_id, role, name, email, phone, password_hash) values ($1,'member',$2,$3,$4,$5) returning id",
      [mc, p.data.full_name, email, p.data.contact_phone, await hashPassword(password)])).rows[0].id;
    const vals = COLS.map((c) => p.data[c]);
    await client.query(`insert into profiles(media_center_id, user_id, code, status, ${COLS.join(",")}) values ($1,$2,$3,'pending',${COLS.map((_, i) => `$${i + 4}`).join(",")})`,
      [mc, uid, code, ...vals]);
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
  await audit(uid, "register", "profile", code);
  await createSession({ uid, role: "member", name: p.data.full_name });
  redirect("/dashboard?welcome=1");
}

export async function memberUpdateAction(_: FormState, f: FormData): Promise<FormState> {
  const s = await requireMember();
  const cur = await one<{ id: number; code: string; photo_key: string | null; status: string }>("select id, code, photo_key, status from profiles where user_id=$1", [s.uid]);
  if (!cur) return { error: "Profile not found." };
  const p = readProfile(f);
  if (!p.success) return { error: p.error.issues[0].message };
  const photo = cur.photo_key;
  try {
    const k = await savePhoto(cur.code, f.get("photo") as File | null);
    if (k) {
      const n = Number((await one<{ c: string }>("select count(*) c from profile_photos where profile_id=$1 and status <> 'rejected'", [cur.id]))!.c);
      if (n >= 6) { await removeFile(k); return { error: "You already have 6 photos. Remove one on the Photos page first." }; }
      await q("insert into profile_photos(profile_id, storage_key, is_main) values ($1,$2,$3)", [cur.id, k, n === 0]);
    }
  } catch (e) { return { error: (e as Error).message }; }
  // Material edits after verification go back to staff review.
  const status = cur.status === "verified" ? "pending" : cur.status;
  await q(`update profiles set ${COLS.map((c, i) => `${c}=$${i + 1}`).join(",")}, photo_key=$${COLS.length + 1}, status=$${COLS.length + 2}, updated_at=now() where id=$${COLS.length + 3}`,
    [...COLS.map((c) => p.data[c]), photo, status, cur.id]);
  await audit(s.uid, "member_update", "profile", cur.code);
  revalidatePath("/dashboard");
  return { ok: status !== cur.status ? "Saved. Your changes will be reviewed by our staff." : "Profile saved." };
}

/* ---------- public inquiry ---------- */
export async function inquiryAction(_: FormState, f: FormData): Promise<FormState> {
  const name = str(f, "name"), phone = str(f, "phone");
  if (name.length < 2 || phone.length < 6) return { error: "Name and phone are required." };
  if (str(f, "website")) return { ok: "Thank you." }; // honeypot
  if (!(await rateLimit(`inquiry:${await clientIp()}`, 5, 600))) return { error: "Too many requests. Please try again in a few minutes." };
  const code = str(f, "profile_code");
  const pid = code ? (await one<{ id: number }>("select id from profiles where code=$1", [code]))?.id ?? null : null;
  await q("insert into inquiries(media_center_id, profile_id, name, phone, email, message) values ($1,$2,$3,$4,$5,$6)",
    [await mediaCenterId(), pid, name, phone, opt(f, "email"), str(f, "message").slice(0, 2000)]);
  return { ok: "Thank you. Our team will call you shortly." };
}

/* ---------- admin ---------- */
export async function adminSaveProfileAction(_: FormState, f: FormData): Promise<FormState> {
  const s = await requireStaff();
  const id = parseInt(str(f, "id")) || null;
  const p = readProfile(f);
  if (!p.success) return { error: p.error.issues[0].message };
  const status = str(f, "status") || "pending";
  const featured = f.get("featured") === "on";
  const code = id ? (await one<{ code: string }>("select code from profiles where id=$1", [id]))!.code : newCode();
  let newKey: string | null = null;
  try {
    newKey = await savePhoto(code, f.get("photo") as File | null);
  } catch (e) { return { error: (e as Error).message }; }
  const photo: string | null = id ? (await one<{ photo_key: string | null }>("select photo_key from profiles where id=$1", [id]))!.photo_key : null;
  const vals = COLS.map((c) => p.data[c]);
  if (id) {
    await q(`update profiles set ${COLS.map((c, i) => `${c}=$${i + 1}`).join(",")}, status=$${COLS.length + 1}, featured=$${COLS.length + 2}, photo_key=$${COLS.length + 3}, updated_at=now() where id=$${COLS.length + 4}`,
      [...vals, status, featured, photo, id]);
    await audit(s.uid, "update", "profile", code, { status });
    if (f.get("remove_photo") === "on") {
      const gone = await q<{ storage_key: string; watermarked_key: string | null }>("delete from profile_photos where profile_id=$1 and is_main returning storage_key, watermarked_key", [id]);
      for (const g of gone) { await removeFile(g.storage_key); await removeFile(g.watermarked_key); }
    }
    if (newKey) {
      await q("update profile_photos set is_main=false where profile_id=$1", [id]);
      await q("insert into profile_photos(profile_id, storage_key, is_main, status) values ($1,$2,true,'approved')", [id, newKey]);
    }
    await syncMainPhoto(id);
  } else {
    const pid = (await one<{ id: number }>(`insert into profiles(media_center_id, code, status, featured, photo_key, ${COLS.join(",")}) values ($1,$2,$3,$4,$5,${COLS.map((_, i) => `$${i + 6}`).join(",")})`,
      [await mediaCenterId(), code, status, featured, newKey, ...vals]))!.id;
    if (newKey) await q("insert into profile_photos(profile_id, storage_key, is_main, status) values ($1,$2,true,'approved')", [pid, newKey]);
    await audit(s.uid, "create", "profile", code);
  }
  revalidatePath("/admin/profiles");
  redirect(`/admin/profiles?saved=${code}`);
}

export async function adminSetStatusAction(f: FormData) {
  const s = await requireStaff();
  const id = parseInt(str(f, "id")), status = str(f, "status");
  await q("update profiles set status=$1, updated_at=now() where id=$2", [status, id]);
  await audit(s.uid, "set_status", "profile", id, { status });
  recomputeSoon();
  revalidatePath("/admin/profiles");
  revalidatePath("/admin");
}

export async function adminDeleteProfileAction(f: FormData) {
  const s = await requireStaff();
  const id = parseInt(str(f, "id"));
  const photos = await q<{ storage_key: string; watermarked_key: string | null }>("select storage_key, watermarked_key from profile_photos where profile_id=$1", [id]);
  const r = await one<{ code: string; photo_key: string | null }>("delete from profiles where id=$1 returning code, photo_key", [id]);
  if (r) {
    for (const ph of photos) { await removeFile(ph.storage_key); await removeFile(ph.watermarked_key); }
    await audit(s.uid, "delete", "profile", r.code);
  }
  redirect("/admin/profiles");
}

export async function adminDeleteDemoAction() {
  const s = await requireStaff();
  if (s.role !== "admin" && s.role !== "super_admin") return;
  const r = await q("delete from profiles where is_demo returning id");
  await audit(s.uid, "delete_demo", "profile", null, { count: r.length });
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function adminReleaseContactAction(f: FormData) {
  const s = await requireStaff();
  const pid = parseInt(str(f, "profile_id"));
  const iid = parseInt(str(f, "inquiry_id")) || null;
  const toName = str(f, "to_name"), toPhone = str(f, "to_phone");
  if (!pid || !toName || !toPhone) return;
  await q("insert into contact_releases(media_center_id, profile_id, inquiry_id, to_name, to_phone, fee_bdt, note, released_by) values ($1,$2,$3,$4,$5,$6,$7,$8)",
    [await mediaCenterId(), pid, iid, toName, toPhone, Number(str(f, "fee_bdt")) || 0, opt(f, "note"), s.uid]);
  if (iid) await q("update inquiries set handled = true where id=$1", [iid]);
  await audit(s.uid, "release_contact", "profile", pid, { to: toName, phone: toPhone, inquiry: iid });
  revalidatePath("/admin/releases");
  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/profiles/${pid}`);
}

export async function adminInquiryHandledAction(f: FormData) {
  const s = await requireStaff();
  const id = parseInt(str(f, "id"));
  await q("update inquiries set handled = not handled where id=$1", [id]);
  await audit(s.uid, "toggle_handled", "inquiry", id);
  revalidatePath("/admin/inquiries");
}

export async function adminSavePackageAction(f: FormData) {
  const s = await requireStaff();
  const id = parseInt(str(f, "id")) || null;
  const vals = [str(f, "name"), str(f, "description"), Number(str(f, "price_bdt")) || 0, parseInt(str(f, "duration_days")) || 30, str(f, "region") === "abroad" ? "abroad" : "bd", parseInt(str(f, "sort")) || 0, f.get("active") === "on"];
  if (!vals[0]) return;
  if (id) await q("update packages set name=$1, description=$2, price_bdt=$3, duration_days=$4, region=$5, sort=$6, active=$7 where id=$8", [...vals, id]);
  else await q("insert into packages(media_center_id, name, description, price_bdt, duration_days, region, sort, active) values ($8,$1,$2,$3,$4,$5,$6,$7)", [...vals, await mediaCenterId()]);
  await audit(s.uid, id ? "update" : "create", "package", id, { name: vals[0] });
  revalidatePath("/admin/packages");
  revalidatePath("/packages");
}

export async function adminDeletePackageAction(f: FormData) {
  const s = await requireStaff();
  const id = parseInt(str(f, "id"));
  await q("delete from packages where id=$1", [id]);
  await audit(s.uid, "delete", "package", id);
  revalidatePath("/admin/packages");
}

export async function adminCreateStaffAction(f: FormData) {
  const s = await requireStaff();
  if (s.role !== "admin" && s.role !== "super_admin") return;
  const email = str(f, "email"), pass = str(f, "password"), role = str(f, "role") === "admin" ? "admin" : "staff";
  if (!email || pass.length < 8) return;
  await q(`insert into users(media_center_id, role, name, email, password_hash) values ($1,$2,$3,$4,$5)
           on conflict (email) do update set role=excluded.role, password_hash=excluded.password_hash, active=true`,
    [await mediaCenterId(), role, str(f, "name") || email, email, await hashPassword(pass)]);
  await audit(s.uid, "upsert_staff", "user", email, { role });
  revalidatePath("/admin/users");
}

export async function adminToggleUserAction(f: FormData) {
  const s = await requireStaff();
  if (s.role !== "admin" && s.role !== "super_admin") return;
  const id = parseInt(str(f, "id"));
  if (id === s.uid) return;
  await q("update users set active = not active where id=$1", [id]);
  await audit(s.uid, "toggle_active", "user", id);
  revalidatePath("/admin/users");
}
