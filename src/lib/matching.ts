import "server-only";
import { pool, q, one } from "./db";
import { sendSms } from "./sms";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
type Cand = {
  id: number; gender: string; age: number; height_cm: number | null; marital_status: string; religion: string;
  district: string | null; country: string; education: string | null; profession: string | null; family_type: string | null;
  last_active_at: Date; interview: number | null; interviewed: boolean;
};
export type Prefs = {
  age_min: number | null; age_max: number | null; marital: string[]; religions: string[]; religion_hard: boolean;
  height_min: number | null; height_max: number | null; height_w: number; education_min: string | null; education_w: number;
  professions: string[]; profession_w: number; districts: string[]; location_w: number; family_type: string | null; family_w: number;
};
export type Rules = {
  plan: string; quota: number; release_hour: number; order_mode: "best" | "newest" | "random"; explore_pct: number; verified_boost: number;
  cooldown_days: number; exposure_cap: number; pause_after: number; w_pref: number; w_behavior: number; w_interview: number;
};

const EDU_RANK: Record<string, number> = { SSC: 1, HSC: 2, Diploma: 3, Bachelor: 4, Masters: 5, MBBS: 5, PhD: 6, Other: 0 };

/* ------------------------------------------------------------------ */
/* Scoring: P(a -> b). Protected traits (gender, ethnicity, skin tone, */
/* disability) are never features. Religion/marital only act as the    */
/* member's own stated filters.                                         */
/* ------------------------------------------------------------------ */
export function hardOk(p: Prefs | undefined, c: Cand) {
  if (!p) return true;
  if (p.age_min && c.age < p.age_min) return false;
  if (p.age_max && c.age > p.age_max) return false;
  if (p.marital.length && !p.marital.includes(c.marital_status)) return false;
  if (p.religion_hard && p.religions.length && !p.religions.includes(c.religion)) return false;
  return true;
}

export function prefFit(p: Prefs | undefined, c: Cand) {
  const reasons: string[] = [];
  if (!p) return { score: 0.5, reasons: ["open preferences"] };
  if (p.age_min || p.age_max) reasons.push("age");
  if (p.religions.length && p.religions.includes(c.religion)) reasons.push("religion");
  let sum = 0, w = 0;
  const add = (weight: number, hit: number, label: string) => {
    if (weight <= 0) return;
    w += weight; sum += weight * hit;
    if (hit >= 0.99) reasons.push(label);
  };
  if (p.height_min || p.height_max) {
    const h = c.height_cm;
    const hit = h == null ? 0.5 : (!p.height_min || h >= p.height_min) && (!p.height_max || h <= p.height_max) ? 1 : 0;
    add(p.height_w, hit, "height");
  }
  if (p.education_min) {
    const hit = c.education == null ? 0.3 : (EDU_RANK[c.education] ?? 0) >= (EDU_RANK[p.education_min] ?? 0) ? 1 : 0;
    add(p.education_w, hit, "education");
  }
  if (p.professions.length) add(p.profession_w, c.profession && p.professions.includes(c.profession) ? 1 : 0, "profession");
  if (p.districts.length) {
    const hit = c.district && p.districts.includes(c.district) ? 1 : p.districts.includes("Abroad") && c.country !== "Bangladesh" ? 1 : 0;
    add(p.location_w, hit, "location");
  }
  if (p.family_type) add(p.family_w, c.family_type === p.family_type ? 1 : 0, "family type");
  if (!p.religion_hard && p.religions.length) add(5, p.religions.includes(c.religion) ? 1 : 0, "religion");
  return { score: w ? sum / w : 0.6, reasons };
}

function behavior(c: Cand) {
  const days = (Date.now() - new Date(c.last_active_at).getTime()) / 86400000;
  return days < 14 ? 1 : days < 60 ? 0.6 : 0.3;
}

/* ------------------------------------------------------------------ */
/* Recompute all pair scores for the media center                     */
/* ------------------------------------------------------------------ */
let running: Promise<number> | null = null;
let again = false;

export function recomputeSoon() {
  if (running) { again = true; return; }
  running = recomputeMatches().catch((e) => { console.error("recompute failed", e); return 0; }).finally(() => {
    running = null;
    if (again) { again = false; recomputeSoon(); }
  });
}

export async function recomputeMatches() {
  const mc = (await one<{ id: number }>("select id from media_centers order by id limit 1"))!.id;
  const rules = (await one<Rules>("select * from suggestion_rules where media_center_id=$1 and plan='free'", [mc]))!;
  const cands = await q<Cand>(`
    select p.id, p.gender, date_part('year', age(p.dob))::int age, p.height_cm, p.marital_status, p.religion, p.district, p.country,
           p.education, p.profession, p.family_type, p.last_active_at,
           (select avg(s.score)::float / 5 from interviews i join interview_scores s on s.interview_id = i.id
             where i.profile_id = p.id and i.outcome = 'approved' and i.id = (select max(id) from interviews where profile_id = p.id and outcome = 'approved')) interview,
           exists (select 1 from interviews i where i.profile_id = p.id and i.outcome = 'approved') interviewed
    from profiles p where p.media_center_id = $1 and p.status = 'verified'`, [mc]);
  const prefRows = await q<Prefs & { profile_id: number }>("select * from preferences");
  const prefs = new Map(prefRows.map((r) => [r.profile_id, r]));
  const blocked = new Set((await q<{ a: number; b: number }>("select blocker_profile a, blocked_profile b from blocks")).flatMap((r) => [`${r.a}:${r.b}`, `${r.b}:${r.a}`]));

  const wSum = rules.w_pref + rules.w_behavior + rules.w_interview || 1;
  const P = (a: Cand, b: Cand) => {
    const f = prefFit(prefs.get(a.id), b);
    const inter = b.interview ?? (b.interviewed ? 0.7 : 0.5);
    const p = (rules.w_pref * f.score + rules.w_behavior * behavior(b) + rules.w_interview * inter) / wSum;
    return { p, pref: f.score, reasons: f.reasons };
  };

  const males = cands.filter((c) => c.gender === "male"), females = cands.filter((c) => c.gender === "female");
  const A: number[] = [], B: number[] = [], PR: number[] = [], PAB: number[] = [], MU: number[] = [], RE: string[] = [];
  for (const m of males) for (const f of females) {
    if (blocked.has(`${m.id}:${f.id}`)) continue;
    if (!hardOk(prefs.get(m.id), f) || !hardOk(prefs.get(f.id), m)) continue;
    const mf = P(m, f), fm = P(f, m);
    const mutual = Math.sqrt(mf.p * fm.p); // S(a,b) = sqrt(P(a->b) * P(b->a))
    const reason = (r: string[]) => (r.length ? `Matches ${r.slice(0, 4).join(", ")}` : "Good overall fit");
    A.push(m.id, f.id); B.push(f.id, m.id); PR.push(mf.pref, fm.pref); PAB.push(mf.p, fm.p); MU.push(mutual, mutual);
    RE.push(reason(mf.reasons), reason(fm.reasons));
  }
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("delete from match_scores where profile_a in (select id from profiles where media_center_id=$1)", [mc]);
    for (let i = 0; i < A.length; i += 5000) {
      await c.query(
        `insert into match_scores(profile_a, profile_b, pref_score, p_ab, mutual_score, reason)
         select * from unnest($1::int[], $2::int[], $3::real[], $4::real[], $5::real[], $6::text[])`,
        [A.slice(i, i + 5000), B.slice(i, i + 5000), PR.slice(i, i + 5000), PAB.slice(i, i + 5000), MU.slice(i, i + 5000), RE.slice(i, i + 5000)]);
    }
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
  return A.length;
}

/* ------------------------------------------------------------------ */
/* Daily batch                                                         */
/* ------------------------------------------------------------------ */
export async function dhakaNow() {
  return (await one<{ d: string; h: number }>("select to_char(now() at time zone 'Asia/Dhaka', 'YYYY-MM-DD') d, extract(hour from now() at time zone 'Asia/Dhaka')::int h"))!;
}

export async function buildBatchFor(profileId: number, opts: { force?: boolean } = {}) {
  const prof = await one<{ id: number; plan: string; media_center_id: number; status: string; user_id: number | null }>(
    "select id, plan, media_center_id, status, user_id from profiles where id=$1", [profileId]);
  if (!prof || prof.status !== "verified") return { created: 0, note: "profile not verified" };
  const r = (await one<Rules>("select * from suggestion_rules where media_center_id=$1 and plan=$2", [prof.media_center_id, prof.plan]))!;
  const { d: today, h } = await dhakaNow();
  if (!opts.force && h < r.release_hour) return { created: 0, note: "before release time" };
  if (await one("select 1 from suggestions where profile_id=$1 and batch_date=$2", [profileId, today])) return { created: 0, note: "already released today" };

  const unanswered = Number((await one<{ c: string }>("select count(*) c from suggestions where profile_id=$1 and state='new' and batch_date < $2", [profileId, today]))!.c);
  if (unanswered >= r.pause_after) return { created: 0, note: `paused: ${unanswered} unanswered suggestions` };

  const pool_ = await q<{ id: number; mutual_score: number; reason: string; created_at: Date; interviewed: boolean; pinned: boolean }>(`
    select c.id, ms.mutual_score, ms.reason, c.created_at,
           exists (select 1 from interviews i where i.profile_id = c.id and i.outcome = 'approved') interviewed,
           exists (select 1 from suggestion_overrides o where o.profile_id = $1 and o.candidate_id = c.id and o.action = 'pin') pinned
    from match_scores ms join profiles c on c.id = ms.profile_b
    where ms.profile_a = $1 and c.status = 'verified'
      and not exists (select 1 from suggestion_overrides o where o.profile_id = $1 and o.candidate_id = c.id and o.action = 'hide')
      and not exists (select 1 from blocks b where (b.blocker_profile = $1 and b.blocked_profile = c.id) or (b.blocker_profile = c.id and b.blocked_profile = $1))
      and not exists (select 1 from suggestions s where s.profile_id = $1 and s.candidate_id = c.id
                        and (s.state <> 'skipped' or s.created_at > now() - make_interval(days => $2)))
      and not exists (select 1 from interests i where i.from_profile = $1 and i.to_profile = c.id and i.action in ('interested','shortlist'))
      and not exists (select 1 from interests i where i.from_profile = $1 and i.to_profile = c.id and i.action = 'skip' and i.created_at > now() - make_interval(days => $2))
      and (select count(*) from suggestions s2 where s2.candidate_id = c.id and s2.created_at > now() - interval '7 days') < $3
    order by ms.mutual_score desc limit 500`, [profileId, r.cooldown_days, r.exposure_cap]);

  const scored = pool_.map((c) => ({ ...c, score: c.mutual_score * (c.interviewed ? 1 + r.verified_boost / 100 : 1) }));
  const sorters = {
    best: (a: typeof scored[0], b: typeof scored[0]) => b.score - a.score,
    newest: (a: typeof scored[0], b: typeof scored[0]) => +new Date(b.created_at) - +new Date(a.created_at),
    random: () => Math.random() - 0.5,
  };
  const pins = scored.filter((c) => c.pinned);
  const rest = scored.filter((c) => !c.pinned).sort((a, b) => b.score - a.score);
  const nExplore = Math.round((r.quota * r.explore_pct) / 100);
  const nMain = Math.max(0, r.quota - pins.length - nExplore);
  const main = rest.slice(0, nMain);
  const tail = rest.slice(Math.max(nMain, r.quota * 2));
  const explore = (tail.length ? tail : rest.slice(nMain)).sort(() => Math.random() - 0.5).slice(0, r.quota - pins.length - main.length);
  const picked = [...pins.map((c) => ({ ...c, explore: false })), ...[...main.map((c) => ({ ...c, explore: false })), ...explore.map((c) => ({ ...c, explore: true }))].sort(sorters[r.order_mode])].slice(0, r.quota);

  let pos = 1;
  for (const c of picked) {
    await q(`insert into suggestions(profile_id, candidate_id, batch_date, position, score, reason, explore) values ($1,$2,$3,$4,$5,$6,$7) on conflict do nothing`,
      [profileId, c.id, today, pos++, c.score, c.explore ? `${c.reason} · new profile for you` : c.reason, c.explore]);
  }
  if (picked.length && prof.user_id && process.env.SMS_API_KEY) {
    const u = await one<{ phone: string | null }>("select phone from users where id=$1", [prof.user_id]);
    if (u?.phone) await sendSms(u.phone, `ARGG Marriage Media: ${picked.length} new suggestions for you today. Login to view.`);
  }
  return { created: picked.length, note: "ok" };
}

/** Release today's batch for every member whose plan release hour has passed. Idempotent. */
export async function runDailyBatches(opts: { force?: boolean } = {}) {
  const members = await q<{ id: number }>("select id from profiles where status='verified' and user_id is not null");
  let created = 0;
  for (const m of members) created += (await buildBatchFor(m.id, opts)).created;
  return { members: members.length, created };
}
