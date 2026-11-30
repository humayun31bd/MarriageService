// Local smoke test for SQL used by rate limits and OTP. Run: node scripts/test-sql.mjs (DATABASE_URL set)
import pg from 'pg';
import { hash, verify } from '@node-rs/argon2';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const rl = `insert into rate_limits(key, window_start, count) values ($1, now(), 1)
 on conflict (key) do update set
   count = case when rate_limits.window_start < now() - make_interval(secs => $2) then 1 else rate_limits.count + 1 end,
   window_start = case when rate_limits.window_start < now() - make_interval(secs => $2) then now() else rate_limits.window_start end
 returning count`;
const counts = [];
for (let i = 0; i < 4; i++) counts.push((await c.query(rl, ['test:x', 600])).rows[0].count);
await c.query("delete from rate_limits where key='test:x'");
console.log('ratelimit counts', counts, counts.join() === '1,2,3,4' ? 'OK' : 'FAIL');
const h = await hash('123456');
await c.query("insert into otp_codes(phone, purpose, code_hash, expires_at) values ('01799999999','login',$1, now() + interval '10 minutes')", [h]);
const o = (await c.query("select id, code_hash from otp_codes where phone='01799999999' and purpose='login' and not used and expires_at > now() order by created_at desc limit 1")).rows[0];
console.log('otp verify', await verify(o.code_hash, '123456') ? 'OK' : 'FAIL', await verify(o.code_hash, '000000') ? 'FAIL' : 'OK');
await c.query("delete from otp_codes where phone='01799999999'");
await c.end();
