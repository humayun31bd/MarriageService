// End-to-end check of Phase 3-5 data flow against the local DB (no browser).
// Usage: node --env-file=.env.local scripts/test-phase35.mjs
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const q = async (s, p = []) => (await pool.query(s, p)).rows;
let fails = 0;
const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) fails++; };

try {
  const t = await q("select count(*)::int n from information_schema.tables where table_name in ('interviews','interview_scores','profile_photos','preferences','match_scores','suggestion_rules','suggestions','interests','conversations','messages','blocks','reports')");
  ok(t[0].n === 12, "all 12 phase 3-5 tables exist");
  ok((await q("select count(*)::int n from suggestion_rules"))[0].n >= 3, "default rules seeded per plan");

  // Hit the running dev server cron endpoint if available
  const base = process.env.TEST_BASE || "http://localhost:3000";
  const r = await fetch(`${base}/api/cron`, { method: "POST", headers: { "x-cron-key": process.env.AUTH_SECRET } }).catch(() => null);
  if (r) {
    const j = await r.json().catch(() => ({}));
    ok(r.status === 200, `cron endpoint ok ${JSON.stringify(j)}`);
    const bad = await fetch(`${base}/api/cron`, { method: "POST" });
    ok(bad.status === 403, "cron endpoint rejects without key");
    const pairs = (await q("select count(*)::int n from match_scores"))[0].n;
    ok(pairs > 0, `match_scores populated (${pairs})`);
    const sym = await q("select count(*)::int n from match_scores a join match_scores b on a.profile_a=b.profile_b and a.profile_b=b.profile_a where abs(a.mutual_score-b.mutual_score) > 1e-5");
    ok(sym[0].n === 0, "mutual score symmetric");
    const same = await q("select count(*)::int n from match_scores m join profiles a on a.id=m.profile_a join profiles b on b.id=m.profile_b where a.gender=b.gender");
    ok(same[0].n === 0, "no same-gender pairs");
  } else console.log("SKIP server checks (dev server not running)");
} finally {
  await pool.end();
}
process.exit(fails ? 1 : 0);
