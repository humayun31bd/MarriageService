// Replace ALL demo profiles with N new Bangladeshi demo profiles (half male, half female), each with an
// illustrated avatar photo (not a real person). Real members / staff-entered non-demo profiles are untouched.
// Usage: node scripts/reset-demo.mjs [count=100]   Env: DATABASE_URL, STORAGE_DIR
import pg from 'pg';
import sharp from 'sharp';
import { mkdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { DISTRICTS, EDUCATION, PROFESSIONS, FAMILY_TYPES, INCOME, POSTED_BY } from '../src/lib/options.mjs';

const N = Number(process.argv[2] || 100);
const PHOTO_DIR = path.resolve(process.env.STORAGE_DIR || './storage', 'photos');
mkdirSync(PHOTO_DIR, { recursive: true });
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const mc = (await c.query('select id from media_centers order by id limit 1')).rows[0].id;

// 1. Remove existing demo profiles and their photo files.
const old = await c.query('select storage_key, watermarked_key from profile_photos ph join profiles p on p.id=ph.profile_id where p.is_demo');
for (const r of old.rows) for (const k of [r.storage_key, r.watermarked_key]) if (k) { try { unlinkSync(path.join(PHOTO_DIR, path.basename(k))); } catch {} }
const del = await c.query('delete from profiles where is_demo');
console.log(`removed demo profiles: ${del.rowCount}`);

// 2. Create N new ones.
let seed = 2026;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const wpick = (pairs) => { let r = rnd() * pairs.reduce((s, p) => s + p[1], 0); for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
const names = {
  male: { Muslim: ['Rahim','Karim','Hasan','Tanvir','Imran','Sabbir','Rakib','Arif','Shakil','Nayeem','Fahim','Mahmud','Sajid','Rifat','Asif','Jubayer','Mehedi','Tareq','Ashraful','Zahid'], other: ['Pritom','Arnab','Sourav','Anik','Joy','Subrata','Dipankar','Shuvo'] },
  female: { Muslim: ['Nusrat','Fatema','Ayesha','Sadia','Tasnim','Sumaiya','Jannat','Mim','Sharmin','Farzana','Rumana','Tania','Lamia','Nabila','Afrin','Mithila','Raisa','Sanjida','Tahmina','Maliha'], other: ['Priya','Ananya','Shreya','Moumita','Riya','Puja','Trisha','Mou'] },
};
const last = { Muslim: ['Ahmed','Hossain','Islam','Rahman','Khan','Chowdhury','Uddin','Sarker','Talukder','Mia','Haque','Kabir'], Hindu: ['Das','Roy','Saha','Biswas','Ghosh','Dey','Sen','Paul'], Christian: ['Gomes','Rozario','Costa','D\'Cruze'], Buddhist: ['Barua','Chakma','Mutsuddi'] };
const female_last = { Muslim: ['Akter','Khatun','Islam','Rahman','Sultana','Chowdhury','Ahmed','Haque'] };
const abouts = ['Simple, family oriented and honest. I value respect and good character.', 'Religious minded person from a respected family. Looking for an understanding life partner.', 'Well educated and career focused, but family comes first.', 'Calm and caring. I enjoy reading, travelling and spending time with family.', 'Practising, kind hearted and ready to settle down with the right person.'];
const expectations = ['Educated, honest and family oriented partner from a good family.', 'Practising, kind and respectful partner who values family.', 'Well settled, understanding and caring person.'];

const SKIN = ['#8d5524', '#a0662f', '#b07642', '#c68642', '#d19a66', '#e0ac69'];
const BG = ['#fde2e4', '#e2ece9', '#dfe7fd', '#fff1e6', '#eae4e9', '#e8f0d9', '#f0efeb', '#d8e2dc'];
const CLOTH = ['#7b2d26', '#1d3557', '#2a9d8f', '#6d597a', '#b56576', '#264653', '#9c6644', '#355070', '#e76f51', '#588157'];
// Flat illustrated portrait, clearly a drawing.
function avatar(gender, hijab) {
  const s = pick(SKIN), bg = pick(BG), cl = pick(CLOTH), hair = pick(['#1b1b1b', '#2b1d14', '#3b2a20']);
  const face = `<ellipse cx="200" cy="175" rx="62" ry="74" fill="${s}"/>
    <ellipse cx="177" cy="172" rx="6" ry="7" fill="#2b1d14"/><ellipse cx="223" cy="172" rx="6" ry="7" fill="#2b1d14"/>
    <path d="M182 210 q18 14 36 0" stroke="#5a2e1d" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const body = `<path d="M70 400 q0-110 130-110 q130 0 130 110z" fill="${cl}"/><rect x="180" y="235" width="40" height="45" fill="${s}"/>`;
  let top;
  if (gender === 'male') {
    top = `<path d="M136 160 q-4-82 64-86 q72 0 66 86 q-8-40-66-44 q-56 4-64 44z" fill="${hair}"/>` +
      (rnd() < 0.4 ? `<path d="M150 200 q50 90 100 0 q-6 60-50 62 q-44-2-50-62z" fill="${hair}" opacity="0.9"/>` : '');
  } else if (hijab) {
    const hc = pick(CLOTH);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${bg}"/>${body}
      <path d="M118 190 q0-118 82-118 q82 0 82 118 q0 70-30 110 h-104 q-30-40-30-110z" fill="${hc}"/>${face}</svg>`;
  } else {
    top = `<path d="M130 175 q-6-100 70-102 q76 2 70 102 l6 120 q-20 10-30 0 l-6-130 q-40-30-80 0 l-6 130 q-10 10-30 0z" fill="${hair}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${bg}"/>${top}${body}${face}
      <path d="M140 160 q10-70 60-68 q52 0 60 68 q-30-36-60-36 q-30 0-60 36z" fill="${hair}"/></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${bg}"/>${body}${face}${top}</svg>`;
}

const used = new Set();
for (let i = 0; i < N; i++) {
  const gender = i % 2 ? 'female' : 'male';
  const religion = wpick([['Muslim', 85], ['Hindu', 10], ['Christian', 3], ['Buddhist', 2]]);
  const first = pick(names[gender][religion === 'Muslim' ? 'Muslim' : 'other']);
  const ln = gender === 'female' && religion === 'Muslim' && rnd() < 0.5 ? pick(female_last.Muslim) : pick(last[religion]);
  const age = gender === 'male' ? 24 + Math.floor(rnd() * 14) : 19 + Math.floor(rnd() * 13);
  const dob = new Date(Date.UTC(2026 - age, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27)));
  const height = gender === 'male' ? 160 + Math.floor(rnd() * 25) : 145 + Math.floor(rnd() * 22);
  const created = new Date(Date.now() - Math.floor(rnd() * 200) * 86400000 - Math.floor(rnd() * 86400000));
  let code; do { code = String(1700000000000 + Math.floor(rnd() * 99999999999)).slice(0, 13); } while (used.has(code)); used.add(code);
  const id = (await c.query(
    `insert into profiles(media_center_id, code, gender, full_name, dob, height_cm, marital_status, religion, district, country,
      education, profession, income_range, family_type, father_occupation, siblings, about, partner_expectation, posted_by,
      contact_phone, status, featured, is_demo, views, created_at, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Bangladesh',$10,$11,$12,$13,$14,$15,$16,$17,$18,'01700000000','verified',$19,true,$20,$21,$21)
     on conflict (code) do nothing returning id`,
    [mc, code, gender, `${first} ${ln}`, dob, height, wpick([['Never Married', 88], ['Divorced', 9], ['Widowed', 3]]), religion,
      pick(DISTRICTS), pick(EDUCATION.slice(1, 7)), pick(PROFESSIONS.slice(0, -1)), pick(INCOME), pick(FAMILY_TYPES),
      pick(['Business', 'Retired Govt. Officer', 'Teacher', 'Farmer', 'Private Job', 'Late']),
      `${Math.floor(rnd() * 3)} brother(s), ${Math.floor(rnd() * 3)} sister(s)`, pick(abouts), pick(expectations), pick(POSTED_BY),
      i < 12, Math.floor(rnd() * 400), created])).rows[0]?.id;
  if (!id) continue;
  const key = `${code}-demo.jpg`;
  await sharp(Buffer.from(avatar(gender, religion === 'Muslim' && rnd() < 0.6))).jpeg({ quality: 88 }).toFile(path.join(PHOTO_DIR, key));
  await c.query("insert into profile_photos(profile_id, storage_key, is_main, status) values ($1,$2,true,'approved')", [id, key]);
  await c.query('update profiles set photo_key=$1 where id=$2', [key, id]);
}
const s = (await c.query("select gender, count(*) from profiles where is_demo group by 1 order by 1")).rows;
console.log('demo profiles now:', s.map((r) => `${r.gender} ${r.count}`).join(', '));
await c.end();
