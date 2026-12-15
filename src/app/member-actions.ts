"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, one, audit } from "@/lib/db";
import { requireMember } from "@/lib/auth";
import { storeUpload, removeFile, syncMainPhoto, MAX_PHOTOS } from "@/lib/photos";
import { recomputeSoon } from "@/lib/matching";
import { maskContacts, freeTextUnlocked, openConversation, isBlocked, TEMPLATES, getConversationFor } from "@/lib/chat";
import { rateLimit, sendSms } from "@/lib/sms";
import type { FormState } from "./actions";
import { MANUAL_METHODS, sslEnabled, sslInit } from "@/lib/payments";
import { destroySession } from "@/lib/auth";
import { removeFile as rmFile } from "@/lib/photos";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => parseInt(str(f, k)) || null;
const arr = (f: FormData, k: string) => f.getAll(k).map(String).filter(Boolean);

type Me = { id: number; code: string; status: string; full_name: string; gender: string; user_id: number };
async function me(): Promise<Me> {
  const s = await requireMember();
  const p = await one<Me>("select id, code, status, full_name, gender, user_id from profiles where user_id=$1", [s.uid]);
  if (!p) redirect("/dashboard");
  return p;
}

/* ---------------- photos ---------------- */
export async function uploadPhotosAction(_: FormState, f: FormData): Promise<FormState> {
  const p = await me();
  const files = f.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) return { error: "Choose at least one photo." };
  const have = Number((await one<{ c: string }>("select count(*) c from profile_photos where profile_id=$1 and status <> 'rejected'", [p.id]))!.c);
  if (have + files.length > MAX_PHOTOS) return { error: `You can have at most ${MAX_PHOTOS} photos. You have ${have}.` };
  try {
    for (const file of files) {
      const key = await storeUpload(p.code, file);
      const isMain = !(await one("select 1 from profile_photos where profile_id=$1 and is_main and status <> 'rejected'", [p.id]));
      await q("insert into profile_photos(profile_id, storage_key, is_main) values ($1,$2,$3)", [p.id, key, isMain]);
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  await audit(p.user_id, "photo_upload", "profile", p.code, { count: files.length });
  revalidatePath("/dashboard/photos");
  return { ok: `${files.length} photo(s) uploaded. Our staff will approve them shortly.` };
}

export async function photoSetMainAction(f: FormData) {
  const p = await me();
  const id = int(f, "id");
  if (!(await one("select 1 from profile_photos where id=$1 and profile_id=$2", [id, p.id]))) return;
  await q("update profile_photos set is_main = (id = $1) where profile_id=$2", [id, p.id]);
  await syncMainPhoto(p.id);
  revalidatePath("/dashboard/photos");
}

export async function photoDeleteAction(f: FormData) {
  const p = await me();
  const r = await one<{ storage_key: string; watermarked_key: string | null; is_main: boolean }>(
    "delete from profile_photos where id=$1 and profile_id=$2 returning storage_key, watermarked_key, is_main", [int(f, "id"), p.id]);
  if (r) {
    await removeFile(r.storage_key); await removeFile(r.watermarked_key);
    if (r.is_main) await q("update profile_photos set is_main = true where id = (select id from profile_photos where profile_id=$1 and status <> 'rejected' order by id limit 1)", [p.id]);
    await syncMainPhoto(p.id);
  }
  revalidatePath("/dashboard/photos");
}

export async function photoVisibilityAction(f: FormData) {
  const p = await me();
  const v = str(f, "visibility");
  if (!["members", "mutual", "staff"].includes(v)) return;
  await q("update profiles set photo_visibility=$1 where id=$2", [v, p.id]);
  revalidatePath("/dashboard/photos");
}

/* ---------------- preferences ---------------- */
export async function savePreferencesAction(_: FormState, f: FormData): Promise<FormState> {
  const p = await me();
  const w = (k: string) => Math.min(10, Math.max(0, parseInt(str(f, k)) || 0));
  const ageMin = int(f, "age_min"), ageMax = int(f, "age_max");
  if (ageMin && ageMax && ageMin > ageMax) return { error: "Minimum age must be below maximum age." };
  await q(`insert into preferences(profile_id, age_min, age_max, marital, religions, religion_hard, height_min, height_max, height_w,
            education_min, education_w, professions, profession_w, districts, location_w, family_type, family_w, confirmed, updated_at)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,false,now())
          on conflict (profile_id) do update set age_min=$2, age_max=$3, marital=$4, religions=$5, religion_hard=$6, height_min=$7, height_max=$8,
            height_w=$9, education_min=$10, education_w=$11, professions=$12, profession_w=$13, districts=$14, location_w=$15,
            family_type=$16, family_w=$17, confirmed=false, updated_at=now()`,
    [p.id, ageMin, ageMax, arr(f, "marital"), arr(f, "religions"), f.get("religion_hard") === "on", int(f, "height_min"), int(f, "height_max"), w("height_w"),
      str(f, "education_min") || null, w("education_w"), arr(f, "professions"), w("profession_w"), arr(f, "districts"), w("location_w"),
      str(f, "family_type") || null, w("family_w")]);
  await audit(p.user_id, "save_preferences", "profile", p.code);
  recomputeSoon(); // re-score in the background (well within the 24h promise)
  revalidatePath("/dashboard/preferences");
  return { ok: "Preferences saved. Your suggestions will update shortly." };
}

/* ---------------- interviews ---------------- */
export async function bookInterviewAction(f: FormData) {
  const p = await me();
  const slotId = int(f, "slot_id");
  if (await one("select 1 from interviews where profile_id=$1 and status='booked'", [p.id])) redirect("/dashboard/interview?err=already");
  const slot = await one<{ id: number; starts_at: Date; mode: string; capacity: number; media_center_id: number; taken: string }>(
    `select s.*, (select count(*) from interviews i where i.slot_id = s.id and i.status='booked') taken
     from interview_slots s where s.id=$1 and s.starts_at > now()`, [slotId]);
  if (!slot || Number(slot.taken) >= slot.capacity) redirect("/dashboard/interview?err=full");
  await q("insert into interviews(media_center_id, profile_id, slot_id, scheduled_at, mode) values ($1,$2,$3,$4,$5)",
    [slot.media_center_id, p.id, slot.id, slot.starts_at, slot.mode]);
  if (p.status === "draft") await q("update profiles set status='pending' where id=$1", [p.id]);
  await audit(p.user_id, "book_interview", "profile", p.code, { slot: slot.id });
  revalidatePath("/dashboard/interview");
  redirect("/dashboard/interview?booked=1");
}

export async function cancelInterviewAction(f: FormData) {
  const p = await me();
  await q("update interviews set status='cancelled' where id=$1 and profile_id=$2 and status='booked'", [int(f, "id"), p.id]);
  await audit(p.user_id, "cancel_interview", "profile", p.code);
  revalidatePath("/dashboard/interview");
}

/* ---------------- interest / shortlist / skip ---------------- */
export async function reactAction(f: FormData) {
  const p = await me();
  if (p.status !== "verified") redirect("/dashboard?needverify=1");
  const cand = int(f, "candidate_id");
  const action = str(f, "action") as "interested" | "shortlist" | "skip";
  if (!cand || !["interested", "shortlist", "skip"].includes(action)) return;
  if (!(await rateLimit(`react:${p.id}`, 60, 3600))) return;
  const c = await one<{ id: number; gender: string; user_id: number | null; status: string }>("select id, gender, user_id, status from profiles where id=$1", [cand]);
  if (!c || c.gender === p.gender || c.status !== "verified" || (await isBlocked(p.id, c.id))) return;

  await q("insert into interests(from_profile, to_profile, action) values ($1,$2,$3) on conflict (from_profile, to_profile, action) do nothing", [p.id, c.id, action]);
  if (action === "skip") await q("delete from interests where from_profile=$1 and to_profile=$2 and action='shortlist'", [p.id, c.id]);
  const state = action === "interested" ? "interested" : action === "shortlist" ? "shortlisted" : "skipped";
  await q("update suggestions set state=$1 where profile_id=$2 and candidate_id=$3", [state, p.id, c.id]);

  if (action === "interested") {
    // If they already showed interest in me, it's mutual: accept both and open a chat.
    const reverse = await one<{ id: number }>("select id from interests where from_profile=$1 and to_profile=$2 and action='interested' and status='pending'", [c.id, p.id]);
    if (reverse) {
      await q("update interests set status='accepted', responded_at=now() where (id=$1) or (from_profile=$2 and to_profile=$3 and action='interested')", [reverse.id, p.id, c.id]);
      await openConversation(p.id, c.id);
    } else if (c.user_id && process.env.SMS_API_KEY) {
      const u = await one<{ phone: string | null }>("select phone from users where id=$1", [c.user_id]);
      if (u?.phone && (await rateLimit(`notify:interest:${c.id}`, 3, 86400))) await sendSms(u.phone, "ARGG Marriage Media: someone is interested in your profile. Login to respond.");
    }
  }
  await q("update profiles set last_active_at=now() where id=$1", [p.id]);
  revalidatePath("/dashboard/suggestions");
  revalidatePath("/dashboard/interests");
}

export async function respondInterestAction(f: FormData) {
  const p = await me();
  const id = int(f, "id");
  const accept = str(f, "decision") === "accept";
  const i = await one<{ id: number; from_profile: number }>(
    "update interests set status=$1, responded_at=now() where id=$2 and to_profile=$3 and action='interested' and status='pending' returning id, from_profile",
    [accept ? "accepted" : "declined", id, p.id]);
  if (i && accept) {
    const conv = await openConversation(p.id, i.from_profile);
    await audit(p.user_id, "accept_interest", "interest", i.id);
    redirect(`/dashboard/messages/${conv}`);
  }
  revalidatePath("/dashboard/interests");
}

/* ---------------- chat ---------------- */
export async function sendMessageAction(_: FormState, f: FormData): Promise<FormState> {
  const p = await me();
  const convId = int(f, "conversation_id")!;
  const conv = await getConversationFor(convId, p.id);
  if (!conv) return { error: "Conversation not found." };
  if (conv.state !== "open") return { error: "This conversation is paused for review." };
  const other = conv.profile_a === p.id ? conv.profile_b : conv.profile_a;
  if (await isBlocked(p.id, other)) return { error: "You cannot message this member." };
  if (!(await rateLimit(`msg:${p.id}`, 30, 600))) return { error: "You are sending messages too fast. Please slow down." };

  const tIdx = str(f, "template");
  let body = str(f, "body").slice(0, 1000).replace(/^\s*\[office\]\s*/i, "");
  const isTemplate = tIdx !== "";
  if (isTemplate) body = TEMPLATES[parseInt(tIdx)] ?? "";
  if (!body) return { error: "Write a message." };
  if (!isTemplate && !(await freeTextUnlocked(conv.id))) return { error: "Please start with one of the suggested messages. Free text unlocks after you both reply." };
  let masked = false;
  if (!conv.contact_released) ({ body, masked } = maskContacts(body));

  await q("insert into messages(conversation_id, sender_profile, body, is_template, masked) values ($1,$2,$3,$4,$5)", [conv.id, p.id, body, isTemplate, masked]);
  await q("update conversations set last_message_at=now() where id=$1", [conv.id]);
  await q("update profiles set last_active_at=now() where id=$1", [p.id]);

  // Offline notification (at most once an hour per conversation)
  const o = await one<{ user_id: number | null; last_active_at: Date }>("select user_id, last_active_at from profiles where id=$1", [other]);
  if (o?.user_id && process.env.SMS_API_KEY && Date.now() - new Date(o.last_active_at).getTime() > 5 * 60000 && (await rateLimit(`notify:msg:${conv.id}:${other}`, 1, 3600))) {
    const u = await one<{ phone: string | null }>("select phone from users where id=$1", [o.user_id]);
    if (u?.phone) await sendSms(u.phone, "ARGG Marriage Media: you have a new message. Login to reply.");
  }
  return { ok: masked ? "Sent. Contact details and links were hidden. Our office releases contacts when both families agree." : "" };
}

export async function blockAction(f: FormData) {
  const p = await me();
  const target = int(f, "profile_id");
  if (!target || target === p.id) return;
  await q("insert into blocks(blocker_profile, blocked_profile) values ($1,$2) on conflict do nothing", [p.id, target]);
  await q("update conversations set state='closed' where (profile_a=$1 and profile_b=$2) or (profile_a=$2 and profile_b=$1)", [Math.min(p.id, target), Math.max(p.id, target)]);
  await audit(p.user_id, "block", "profile", target);
  recomputeSoon();
  redirect("/dashboard/messages?blocked=1");
}

export async function reportAction(_: FormState, f: FormData): Promise<FormState> {
  const p = await me();
  const target = int(f, "profile_id");
  const reason = str(f, "reason").slice(0, 1000);
  if (!target || reason.length < 5) return { error: "Please describe the problem." };
  const conv = int(f, "conversation_id");
  await q("insert into reports(reporter_profile, reported_profile, conversation_id, reason) values ($1,$2,$3,$4)", [p.id, target, conv, reason]);
  if (conv) await q("update conversations set state='frozen' where id=$1 and (profile_a=$2 or profile_b=$2)", [conv, p.id]);
  await audit(p.user_id, "report", "profile", target, { conversation: conv });
  return { ok: "Thank you. Our staff will review this. The conversation is paused meanwhile." };
}

/* ---------------- plans & payments ---------------- */
export async function placeOrderAction(_: FormState, f: FormData): Promise<FormState> {
  const p = await me();
  const pkg = await one<{ id: number; plan: string; duration_days: number; price_bdt: string; media_center_id: number }>(
    "select id, plan, duration_days, price_bdt, media_center_id from packages where id=$1 and active and price_bdt > 0", [int(f, "package_id")]);
  if (!pkg) return { error: "Choose a package." };
  const method = str(f, "method");
  if (!(await rateLimit(`order:${p.id}`, 10, 3600))) return { error: "Too many attempts. Please try later." };
  if (method === "sslcommerz") {
    if (!sslEnabled()) return { error: "Card payment is not available yet. Please use bKash or Nagad." };
    const o = (await one<{ id: number; amount_bdt: string }>(
      "insert into orders(media_center_id, profile_id, user_id, package_id, plan, duration_days, amount_bdt, method) values ($1,$2,$3,$4,$5,$6,$7,'sslcommerz') returning id, amount_bdt",
      [pkg.media_center_id, p.id, p.user_id, pkg.id, pkg.plan, pkg.duration_days, pkg.price_bdt]))!;
    const u = await one<{ phone: string; email: string | null }>("select phone, email from users where id=$1", [p.user_id]);
    let url: string;
    try { url = await sslInit(o, { name: p.full_name, phone: u?.phone ?? "", email: u?.email }); }
    catch (e) { return { error: (e as Error).message }; }
    redirect(url);
  }
  if (!(method in MANUAL_METHODS)) return { error: "Choose a payment method." };
  const trx = str(f, "trx_id").toUpperCase().replace(/\s/g, "");
  const payer = str(f, "payer_phone");
  if (!/^[A-Z0-9]{8,12}$/.test(trx)) return { error: "Enter the Transaction ID from your payment SMS (8 to 12 letters/numbers)." };
  if (await one("select 1 from orders where method=$1 and trx_id=$2 and status <> 'rejected'", [method, trx])) return { error: "This Transaction ID was already submitted." };
  await q("insert into orders(media_center_id, profile_id, user_id, package_id, plan, duration_days, amount_bdt, method, trx_id, payer_phone) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    [pkg.media_center_id, p.id, p.user_id, pkg.id, pkg.plan, pkg.duration_days, pkg.price_bdt, method, trx, payer || null]);
  await audit(p.user_id, "order_submit", "profile", p.code, { method, trx });
  revalidatePath("/dashboard/plan");
  return { ok: "Thank you! We will verify your payment within a few hours and activate your plan." };
}

/* ---------------- privacy: delete account ---------------- */
export async function deleteAccountAction(_: FormState, f: FormData): Promise<FormState> {
  const p = await me();
  if (str(f, "confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const photos = await q<{ storage_key: string; watermarked_key: string | null }>("select storage_key, watermarked_key from profile_photos where profile_id=$1", [p.id]);
  for (const ph of photos) { await rmFile(ph.storage_key); await rmFile(ph.watermarked_key); }
  await q("insert into account_deletions(code, reason) values ($1,$2)", [p.code, str(f, "reason").slice(0, 500) || null]);
  await audit(p.user_id, "account_delete", "profile", p.code);
  // orders keep amounts for accounting but lose the link (on delete set null); inquiries are unlinked
  await q("update inquiries set profile_id=null where profile_id=$1", [p.id]);
  await q("delete from profiles where id=$1", [p.id]);
  // user row is kept only as an anonymised tombstone because audit/payment records reference it
  await q("update users set active=false, name='Deleted member', email=null, phone=null, password_hash='deleted' where id=$1", [p.user_id]);
  await destroySession();
  redirect("/?deleted=1");
}

export async function markReadAction(conversationId: number) {
  const p = await me();
  await q(`update messages set read_at=now() where conversation_id=$1 and sender_profile <> $2 and read_at is null
           and exists (select 1 from conversations c where c.id=$1 and (c.profile_a=$2 or c.profile_b=$2))`, [conversationId, p.id]);
}
