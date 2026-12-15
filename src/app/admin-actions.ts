"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, one, audit, mediaCenterId } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { removeFile, syncMainPhoto, makeWatermark } from "@/lib/photos";
import { recomputeMatches, recomputeSoon, runDailyBatches, buildBatchFor } from "@/lib/matching";
import { sendSms } from "@/lib/sms";
import { activateOrder } from "@/lib/payments";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => parseInt(str(f, k)) || null;
const AREAS = ["identity", "family", "expectations", "communication", "risk"] as const;

async function notifyMember(profileId: number, text: string) {
  const u = await one<{ phone: string | null }>("select u.phone from profiles p join users u on u.id = p.user_id where p.id=$1", [profileId]);
  if (u?.phone) await sendSms(u.phone, text);
}

/* ---------------- interview slots ---------------- */
export async function adminCreateSlotsAction(f: FormData) {
  const s = await requireStaff();
  const date = str(f, "date"), from = str(f, "from") || "10:00", to = str(f, "to") || "17:00";
  const every = Math.max(15, int(f, "every") ?? 30);
  const mode = str(f, "mode") || "phone";
  const cap = Math.max(1, int(f, "capacity") ?? 1);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) redirect("/admin/interviews?err=date");
  const mc = await mediaCenterId();
  const r = await one<{ n: string }>(
    `with t as (select generate_series(($1 || ' ' || $2)::timestamp, ($1 || ' ' || $3)::timestamp - make_interval(mins => $4), make_interval(mins => $4)) ts)
     insert into interview_slots(media_center_id, staff_id, starts_at, mode, capacity)
     select $5, $6, ts at time zone 'Asia/Dhaka', $7, $8 from t returning (select count(*) from t) n`,
    [date, from, to, every, mc, s.uid, mode, cap]);
  await audit(s.uid, "create_slots", "interview_slots", date, { from, to, every, mode, n: r?.n });
  revalidatePath("/admin/interviews");
}

export async function adminDeleteSlotAction(f: FormData) {
  const s = await requireStaff();
  await q("delete from interview_slots s where id=$1 and not exists (select 1 from interviews i where i.slot_id=s.id and i.status='booked')", [int(f, "id")]);
  await audit(s.uid, "delete_slot", "interview_slots", int(f, "id"));
  revalidatePath("/admin/interviews");
}

/** Staff can also book an interview for a member directly (phone calls). */
export async function adminBookInterviewAction(f: FormData) {
  const s = await requireStaff();
  const code = str(f, "code").toUpperCase();
  const p = await one<{ id: number; status: string }>("select id, status from profiles where code=$1", [code]);
  if (!p) redirect("/admin/interviews?err=profile");
  const at = str(f, "at");
  const mode = str(f, "mode") || "phone";
  const r = await one<{ id: number }>(
    "insert into interviews(media_center_id, profile_id, interviewer_id, scheduled_at, mode) values ($1,$2,$3,($4)::timestamp at time zone 'Asia/Dhaka',$5) returning id",
    [await mediaCenterId(), p.id, s.uid, at, mode]);
  if (p.status === "draft") await q("update profiles set status='pending' where id=$1", [p.id]);
  await audit(s.uid, "book_interview", "profile", code, { interview: r!.id });
  redirect(`/admin/interviews/${r!.id}`);
}

/* ---------------- interview form ---------------- */
export async function adminCompleteInterviewAction(f: FormData) {
  const s = await requireStaff();
  const id = int(f, "id")!;
  const outcome = str(f, "outcome");
  if (!["approved", "rejected", "followup", "no_show"].includes(outcome)) redirect(`/admin/interviews/${id}?err=outcome`);
  const iv = await one<{ id: number; profile_id: number }>("select id, profile_id from interviews where id=$1", [id]);
  if (!iv) redirect("/admin/interviews");
  const scores = AREAS.map((a) => [a, int(f, `score_${a}`)] as const);
  if (outcome !== "no_show" && scores.some(([, v]) => !v || v < 1 || v > 5)) redirect(`/admin/interviews/${id}?err=scores`);
  const idChecked = f.get("id_checked") === "on";
  if (outcome === "approved" && !idChecked) redirect(`/admin/interviews/${id}?err=id`);
  const reason = str(f, "reject_reason");
  if (outcome === "rejected" && !reason) redirect(`/admin/interviews/${id}?err=reason`);

  if (outcome === "no_show") {
    await q("update interviews set status='no_show', interviewer_id=$2, notes=$3, completed_at=now() where id=$1", [id, s.uid, str(f, "notes")]);
  } else {
    await q("update interviews set status='completed', outcome=$2, interviewer_id=$3, notes=$4, reject_reason=$5, id_checked=$6, completed_at=now() where id=$1",
      [id, outcome, s.uid, str(f, "notes"), reason || null, idChecked]);
    await q("delete from interview_scores where interview_id=$1", [id]);
    for (const [a, v] of scores) await q("insert into interview_scores(interview_id, area, score) values ($1,$2,$3)", [id, a, v]);
  }
  if (outcome === "approved") {
    await q("update profiles set status='verified', reject_reason=null, updated_at=now() where id=$1", [iv.profile_id]);
    await notifyMember(iv.profile_id, "ARGG Marriage Media: your profile is verified. You will start receiving match suggestions daily.");
  } else if (outcome === "rejected") {
    await q("update profiles set status='paused', reject_reason=$2, updated_at=now() where id=$1", [iv.profile_id, reason]);
    await notifyMember(iv.profile_id, "ARGG Marriage Media: your profile could not be approved yet. Please login or call our office for details.");
  }
  await audit(s.uid, "interview_" + outcome, "interview", id, Object.fromEntries(scores));
  recomputeSoon();
  revalidatePath("/admin/interviews");
  redirect(`/admin/interviews/${id}?saved=1`);
}

/* ---------------- photo approval ---------------- */
export async function adminPhotoReviewAction(f: FormData) {
  const s = await requireStaff();
  const id = int(f, "id");
  const decision = str(f, "decision");
  const ph = await one<{ profile_id: number; storage_key: string; watermarked_key: string | null }>("select profile_id, storage_key, watermarked_key from profile_photos where id=$1", [id]);
  if (!ph) return;
  if (decision === "approve") {
    const wm = await makeWatermark(ph.storage_key).catch(() => null);
    await q("update profile_photos set status='approved', watermarked_key=coalesce($2, watermarked_key) where id=$1", [id, wm]);
  } else if (decision === "reject") {
    await q("update profile_photos set status='rejected', is_main=false where id=$1", [id]);
    await removeFile(ph.watermarked_key);
  } else if (decision === "main") {
    await q("update profile_photos set is_main = (id=$1) where profile_id=$2", [id, ph.profile_id]);
  }
  // make sure some approved photo is main
  await q(`update profile_photos set is_main=true where id = (select id from profile_photos where profile_id=$1 and status='approved' order by id limit 1)
           and not exists (select 1 from profile_photos where profile_id=$1 and status='approved' and is_main)`, [ph.profile_id]);
  await syncMainPhoto(ph.profile_id);
  await audit(s.uid, "photo_" + decision, "photo", id);
  revalidatePath("/admin/photos");
}

/* ---------------- suggestion rules ---------------- */
export async function adminSaveRulesAction(f: FormData) {
  const s = await requireStaff();
  const plan = str(f, "plan");
  const mc = await mediaCenterId();
  const n = (k: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, int(f, k) ?? lo));
  const before = await one("select * from suggestion_rules where media_center_id=$1 and plan=$2", [mc, plan]);
  if (!before) return;
  await q("insert into suggestion_rules_history(media_center_id, plan, snapshot, changed_by) values ($1,$2,$3,$4)", [mc, plan, JSON.stringify(before), s.uid]);
  const orderMode = ["best", "newest", "random"].includes(str(f, "order_mode")) ? str(f, "order_mode") : "best";
  await q(`update suggestion_rules set quota=$3, release_hour=$4, order_mode=$5, explore_pct=$6, verified_boost=$7, cooldown_days=$8,
           exposure_cap=$9, pause_after=$10, w_pref=$11, w_behavior=$12, w_interview=$13, updated_by=$14, updated_at=now()
           where media_center_id=$1 and plan=$2`,
    [mc, plan, n("quota", 1, 50), n("release_hour", 0, 23), orderMode, n("explore_pct", 0, 50), n("verified_boost", 0, 100), n("cooldown_days", 1, 365),
      n("exposure_cap", 1, 500), n("pause_after", 1, 100), n("w_pref", 0, 100), n("w_behavior", 0, 100), n("w_interview", 0, 100), s.uid]);
  await audit(s.uid, "save_rules", "suggestion_rules", plan);
  recomputeSoon();
  revalidatePath("/admin/matching");
}

export async function adminRecomputeAction() {
  const s = await requireStaff();
  const n = await recomputeMatches();
  await audit(s.uid, "recompute_matches", "match_scores", null, { pairs: n });
  redirect(`/admin/matching?pairs=${n}`);
}

export async function adminRunBatchAction(f: FormData) {
  const s = await requireStaff();
  const code = str(f, "code").toUpperCase();
  if (code) {
    const p = await one<{ id: number }>("select id from profiles where code=$1", [code]);
    const r = p ? await buildBatchFor(p.id, { force: true }) : { created: 0, note: "profile not found" };
    await audit(s.uid, "run_batch", "profile", code, r);
    redirect(`/admin/matching?code=${code}&batch=${r.created}&note=${encodeURIComponent(r.note)}`);
  }
  const r = await runDailyBatches({ force: true });
  await audit(s.uid, "run_batch_all", "suggestions", null, r);
  redirect(`/admin/matching?batch=${r.created}&note=${encodeURIComponent(`${r.members} members`)}`);
}

export async function adminOverrideAction(f: FormData) {
  const s = await requireStaff();
  const code = str(f, "code").toUpperCase(), cand = str(f, "candidate").toUpperCase(), action = str(f, "action");
  const [a, b] = await Promise.all([one<{ id: number }>("select id from profiles where code=$1", [code]), one<{ id: number }>("select id from profiles where code=$1", [cand])]);
  if (!a || !b) redirect(`/admin/matching?code=${code}&err=notfound`);
  if (action === "remove") await q("delete from suggestion_overrides where profile_id=$1 and candidate_id=$2", [a.id, b.id]);
  else if (action === "pin" || action === "hide")
    await q("insert into suggestion_overrides(profile_id, candidate_id, action, created_by) values ($1,$2,$3,$4) on conflict (profile_id, candidate_id) do update set action=$3, created_by=$4, created_at=now()", [a.id, b.id, action, s.uid]);
  await audit(s.uid, "override_" + action, "profile", code, { candidate: cand });
  redirect(`/admin/matching?code=${code}`);
}

/* ---------------- payments ---------------- */
export async function adminOrderAction(f: FormData) {
  const s = await requireStaff();
  const id = int(f, "id")!, action = str(f, "action");
  if (action === "approve") await activateOrder(id, s.uid);
  else if (action === "reject") {
    const o = await one<{ user_id: number | null }>("update orders set status='rejected', verified_by=$2, note=$3 where id=$1 and status='pending' returning user_id", [id, s.uid, str(f, "note") || null]);
    if (o?.user_id) {
      const u = await one<{ phone: string | null }>("select phone from users where id=$1", [o.user_id]);
      if (u?.phone) await sendSms(u.phone, "ARGG Marriage Media: we could not verify your payment. Please check the Transaction ID or call our office.");
    }
    await audit(s.uid, "order_rejected", "order", id);
  }
  revalidatePath("/admin/payments");
}

/** Record a cash/bank payment taken at the office and activate immediately. */
export async function adminRecordPaymentAction(f: FormData) {
  const s = await requireStaff();
  const code = str(f, "code").toUpperCase();
  const p = await one<{ id: number; user_id: number | null; media_center_id: number }>("select id, user_id, media_center_id from profiles where code=$1", [code]);
  const k = await one<{ id: number; plan: string; duration_days: number; price_bdt: string }>("select id, plan, duration_days, price_bdt from packages where id=$1", [int(f, "package_id")]);
  if (!p || !k) redirect("/admin/payments?err=notfound");
  const method = ["cash", "bank", "bkash", "nagad"].includes(str(f, "method")) ? str(f, "method") : "cash";
  const amount = Number(str(f, "amount")) || Number(k.price_bdt);
  const o = await one<{ id: number }>(
    "insert into orders(media_center_id, profile_id, user_id, package_id, plan, duration_days, amount_bdt, method, trx_id, note) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id",
    [p.media_center_id, p.id, p.user_id, k.id, k.plan, k.duration_days, amount, method, str(f, "trx_id").toUpperCase() || null, `Recorded by staff. ${str(f, "note")}`]);
  await activateOrder(o!.id, s.uid);
  redirect("/admin/payments?recorded=1");
}

/* ---------------- rule rollback ---------------- */
export async function adminRollbackRulesAction(f: FormData) {
  const s = await requireStaff();
  const h = await one<{ media_center_id: number; plan: string; snapshot: Record<string, unknown> }>("select media_center_id, plan, snapshot from suggestion_rules_history where id=$1", [int(f, "id")]);
  if (!h) return;
  const cur = await one("select * from suggestion_rules where media_center_id=$1 and plan=$2", [h.media_center_id, h.plan]);
  await q("insert into suggestion_rules_history(media_center_id, plan, snapshot, changed_by) values ($1,$2,$3,$4)", [h.media_center_id, h.plan, JSON.stringify(cur), s.uid]);
  const k = ["quota", "release_hour", "order_mode", "explore_pct", "verified_boost", "cooldown_days", "exposure_cap", "pause_after", "w_pref", "w_behavior", "w_interview"];
  await q(`update suggestion_rules set ${k.map((c, i) => `${c}=$${i + 3}`).join(",")}, updated_by=$${k.length + 3}, updated_at=now() where media_center_id=$1 and plan=$2`,
    [h.media_center_id, h.plan, ...k.map((c) => h.snapshot[c]), s.uid]);
  await audit(s.uid, "rollback_rules", "suggestion_rules", h.plan, { history: int(f, "id") });
  recomputeSoon();
  revalidatePath("/admin/matching");
}

export async function adminSetPlanAction(f: FormData) {
  const s = await requireStaff();
  const id = int(f, "profile_id"), plan = str(f, "plan");
  if (!["free", "silver", "gold"].includes(plan)) return;
  const until = str(f, "until");
  await q("update profiles set plan=$2, plan_expires_at=$3 where id=$1", [id, plan, plan === "free" ? null : until || null]);
  await audit(s.uid, "set_plan", "profile", id, { plan, until });
  revalidatePath(`/admin/profiles/${id}`);
}

/* ---------------- chat moderation ---------------- */
export async function adminConversationAction(f: FormData) {
  const s = await requireStaff();
  const id = int(f, "id"), action = str(f, "action");
  if (action === "release") {
    await q("update conversations set contact_released=true where id=$1", [id]);
    const c = await one<{ profile_a: number; profile_b: number }>("select profile_a, profile_b from conversations where id=$1", [id]);
    if (c) {
      await q("insert into messages(conversation_id, sender_profile, body, is_template) values ($1,$2,$3,true)",
        [id, c.profile_a, "[Office] Both families agreed. Contact details can now be shared in this chat."]);
    }
  } else if (["open", "frozen", "closed"].includes(action)) {
    await q("update conversations set state=$2 where id=$1", [id, action]);
  }
  await audit(s.uid, "conversation_" + action, "conversation", id);
  revalidatePath(`/admin/conversations/${id}`);
  revalidatePath("/admin/reports");
}

export async function adminResolveReportAction(f: FormData) {
  const s = await requireStaff();
  const id = int(f, "id"), action = str(f, "action"), note = str(f, "resolution");
  const r = await one<{ reported_profile: number; conversation_id: number | null }>("select reported_profile, conversation_id from reports where id=$1", [id]);
  if (!r) return;
  if (action === "pause_profile") {
    await q("update profiles set status='paused', updated_at=now() where id=$1", [r.reported_profile]);
    recomputeSoon();
  }
  if (action === "reopen_chat" && r.conversation_id) await q("update conversations set state='open' where id=$1", [r.conversation_id]);
  await q("update reports set status=$2, resolution=$3 where id=$1", [id, action === "dismiss" || action === "reopen_chat" ? "resolved" : "actioned", note || action]);
  await audit(s.uid, "report_" + action, "report", id);
  revalidatePath("/admin/reports");
}
