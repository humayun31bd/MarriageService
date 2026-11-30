// Ops check: verify a user's password and print profile counts. Usage: node scripts/check-login.mjs <email> <password>
import pg from 'pg';
import { verify } from '@node-rs/argon2';
const [email, pass] = process.argv.slice(2);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const u = (await c.query('select password_hash, role, active from users where email=$1', [email])).rows[0];
console.log('user', email, u ? { role: u.role, active: u.active, passwordOk: await verify(u.password_hash, pass) } : 'NOT FOUND');
console.log((await c.query("select status, count(*)::int from profiles group by 1 order by 1")).rows);
await c.end();
