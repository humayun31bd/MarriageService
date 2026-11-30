// HTTP smoke test of member + admin pages for phases 3-5 using minted sessions.
// Usage: TEST_BASE=http://localhost:3123 node --env-file=.env.local scripts/smoke-pages.mjs
import pg from "pg";
import { SignJWT } from "jose";
const base = process.env.TEST_BASE || "http://localhost:3000";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const q = async (s, p = []) => (await pool.query(s, p)).rows;
const key = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");
const tok = (uid, role, name) => new SignJWT({ uid, role, name }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(key);
let fails = 0;
async function get(path, cookie, expect = /./) {
  const r = await fetch(base + path, { headers: { cookie: `ms_session=${cookie}` }, redirect: "manual" });
  const body = await r.text();
  const good = r.status === 200 && expect.test(body) && !/Application error|Internal Server Error/.test(body);
  console.log(`${good ? "PASS" : "FAIL"} ${r.status} ${path}`);
  if (!good) fails++;
  return body;
}

try {
  // two smoke members bound to verified demo profiles of opposite gender
  const [m, f] = await Promise.all(["male", "female"].map(async (g) => (await q("select id, code from profiles where status='verified' and gender=$1 and user_id is null order by id limit 1", [g]))[0]));
  const mkUser = async (p, tag) => {
    const phone = `0199900000${tag === "m" ? 1 : 2}`;
    await q("update profiles set user_id=null where user_id in (select id from users where phone=$1)", [phone]);
    await q("delete from users where phone=$1", [phone]);
    const u = (await q(`insert into users(media_center_id, role, name, phone, password_hash) values ((select id from media_centers limit 1),'member',$1,$2,'x') returning id`, [`Smoke ${tag}`, phone]))[0];
    await q("update profiles set user_id=$1 where id=$2", [u.id, p.id]);
    return u.id;
  };
  const um = await mkUser(m, "m"), uf = await mkUser(f, "f");
  const cm = await tok(um, "member", "Smoke m"), cf = await tok(uf, "member", "Smoke f");
  const admin = (await q("select id from users where role in ('super_admin','admin') order by id limit 1"))[0].id;
  const ca = await tok(admin, "admin", "Admin");

  for (const p of ["/dashboard", "/dashboard/photos", "/dashboard/interview", "/dashboard/preferences", "/dashboard/interests", "/dashboard/messages"]) await get(p, cm);
  await get("/dashboard/suggestions", cm, /suggestions/i);
  await get(`/profile/${f.code}`, cm, /Interested/);

  // mutual interest -> conversation -> masked message
  await q("insert into interests(from_profile,to_profile,action,status) values ($1,$2,'interested','accepted'),($2,$1,'interested','accepted') on conflict do nothing", [m.id, f.id]);
  const conv = (await q("insert into conversations(profile_a,profile_b) values ($1,$2) on conflict (profile_a,profile_b) do update set state='open' returning id", [Math.min(m.id, f.id), Math.max(m.id, f.id)]))[0].id;
  await q("insert into messages(conversation_id, sender_profile, body, is_template) values ($1,$2,'Hello smoke test',true)", [conv, m.id]);
  await get(`/dashboard/messages/${conv}`, cf, /Hello smoke test/);
  await get("/dashboard/interests?tab=mutual", cf, /Open chat/);

  for (const p of ["/admin/interviews", "/admin/photos", "/admin/matching", `/admin/matching?code=${m.code}`, "/admin/reports", `/admin/conversations/${conv}`]) await get(p, ca);

  // cleanup: detach smoke users
  await q("delete from conversations where id=$1", [conv]);
  await q("delete from interests where (from_profile=$1 and to_profile=$2) or (from_profile=$2 and to_profile=$1)", [m.id, f.id]);
  await q("delete from suggestions where profile_id in ($1,$2)", [m.id, f.id]);
  await q("update profiles set user_id=null where id in ($1,$2)", [m.id, f.id]);
  await q("delete from users where id in ($1,$2)", [um, uf]);
} finally {
  await pool.end();
}
process.exit(fails ? 1 : 0);
