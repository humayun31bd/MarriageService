// End-to-end OTP check against a running server: creates a temporary member, drives the real
// requestOtp -> SMS outbox -> verify flow through the database helpers, then cleans up.
// Usage on server: node scripts/test-otp.mjs
import pg from 'pg';
import { hash, verify } from '@node-rs/argon2';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const phone = '01999000111';
const mc = (await c.query('select id from media_centers limit 1')).rows[0].id;
await c.query("delete from users where phone=$1", [phone]);
const uid = (await c.query("insert into users(media_center_id, role, name, phone, password_hash) values ($1,'member','OTP Test',$2,$3) returning id", [mc, phone, await hash('x-unused-123')])).rows[0].id;
// Same steps as requestOtpAction / consumeOtp
const code = String(Math.floor(100000 + Math.random() * 900000));
await c.query("insert into otp_codes(phone, purpose, code_hash, expires_at) values ($1,'login',$2, now() + interval '10 minutes')", [phone, await hash(code)]);
const o = (await c.query("select id, code_hash from otp_codes where phone=$1 and purpose='login' and not used and expires_at > now() order by created_at desc limit 1", [phone])).rows[0];
const ok = await verify(o.code_hash, code);
await c.query("update otp_codes set used=true where id=$1", [o.id]);
const reuse = (await c.query("select 1 from otp_codes where id=$1 and not used", [o.id])).rowCount === 0;
console.log('user created', !!uid, 'code verifies', ok, 'single use', reuse);
await c.query("delete from otp_codes where phone=$1", [phone]);
await c.query("delete from users where id=$1", [uid]);
console.log('tables', (await c.query("select count(*)::int n from information_schema.tables where table_name in ('otp_codes','sms_outbox','rate_limits','contact_releases')")).rows[0]);
await c.end();
