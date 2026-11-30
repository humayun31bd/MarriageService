// Seed: media center, admin user, packages, and (optionally) demo profiles.
// Env: DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, SEED_DEMO_COUNT (default 600, 0 to skip)
import pg from 'pg';
import { hash } from '@node-rs/argon2';
import { DISTRICTS, RELIGIONS, EDUCATION, PROFESSIONS, COUNTRIES, FAMILY_TYPES, INCOME, POSTED_BY } from '../src/lib/options.mjs';

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();

let mc = (await c.query('select id from media_centers order by id limit 1')).rows[0]?.id;
if (!mc) mc = (await c.query("insert into media_centers(name) values ('ARGG Marriage Media') returning id")).rows[0].id;

const email = process.env.ADMIN_EMAIL || 'admin@arggbd.com';
const pass = process.env.ADMIN_PASSWORD;
if (pass) {
  const h = await hash(pass);
  await c.query(
    `insert into users(media_center_id, role, name, email, password_hash) values ($1,'admin','Administrator',$2,$3)
     on conflict (email) do update set password_hash = excluded.password_hash, role = 'admin', active = true`,
    [mc, email, h]);
  console.log('admin user ready:', email);
}

if (!(await c.query('select 1 from packages limit 1')).rowCount) {
  const pk = [
    ['Free Registration', 'Create your profile and browse verified profiles.', 0, 365, 'bd', 1],
    ['Silver', 'Interview, verified badge, 5 suggestions a day and messaging.', 5000, 90, 'bd', 2],
    ['Gold', '10 suggestions a day, priority matching and 2 contact releases.', 12000, 180, 'bd', 3],
    ['Premium Assisted', 'Our staff shortlist and arrange meetings until your marriage.', 20000, 365, 'bd', 4],
    ['NRB Standard', 'For Bangladeshis living abroad. Video interview and local family verification.', 15000, 180, 'abroad', 5],
    ['NRB Premium', 'Dedicated matchmaker, family meetings arranged in Bangladesh.', 30000, 365, 'abroad', 6],
  ];
  for (const p of pk) await c.query('insert into packages(media_center_id,name,description,price_bdt,duration_days,region,sort) values ($1,$2,$3,$4,$5,$6,$7)', [mc, ...p]);
  console.log('packages seeded');
}

const want = Number(process.env.SEED_DEMO_COUNT ?? 600);
const have = Number((await c.query('select count(*) from profiles where is_demo')).rows[0].count);
if (want > have) {
  let seed = 42;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const wpick = (pairs) => { let r = rnd() * pairs.reduce((s, p) => s + p[1], 0); for (const [v, w] of pairs) { if ((r -= w) <= 0) return v; } return pairs[0][0]; };
  const male = ['Rahim','Karim','Hasan','Tanvir','Imran','Sabbir','Rakib','Arif','Shakil','Nayeem','Fahim','Mahmud','Sajid','Rifat','Asif','Jubayer','Mehedi','Shuvo','Anik','Rony','Sourav','Pritom','Joy','Arnab'];
  const female = ['Nusrat','Fatema','Ayesha','Sadia','Tasnim','Sumaiya','Jannat','Mim','Sharmin','Farzana','Rumana','Tania','Lamia','Nabila','Afrin','Mithila','Priya','Ananya','Shreya','Moumita','Tisha','Riya','Maria','Esha'];
  const last = ['Ahmed','Hossain','Islam','Rahman','Khan','Chowdhury','Uddin','Akter','Begum','Sarker','Das','Roy','Paul','Biswas','Talukder','Mia'];
  const abouts = [
    'Simple, family oriented and honest. I value respect and good character.',
    'Religious minded person from a respected family. Looking for an understanding life partner.',
    'Well educated and career focused, but family comes first.',
    'Calm and caring. I enjoy reading, travelling and spending time with family.',
    'Practising, kind hearted and ready to settle down with the right person.',
  ];
  const expectations = [
    'Educated, honest and family oriented partner from a good family.',
    'Practising, kind and respectful partner who values family.',
    'Well settled, understanding and caring person.',
  ];
  for (let i = have; i < want; i++) {
    const gender = rnd() < 0.5 ? 'male' : 'female';
    const religion = wpick([['Muslim', 85], ['Hindu', 10], ['Christian', 3], ['Buddhist', 2]]);
    const first = gender === 'male' ? pick(male) : pick(female);
    const age = gender === 'male' ? 23 + Math.floor(rnd() * 17) : 19 + Math.floor(rnd() * 15);
    const dob = new Date(Date.UTC(2026 - age, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27)));
    const height = gender === 'male' ? 160 + Math.floor(rnd() * 25) : 145 + Math.floor(rnd() * 25);
    const country = rnd() < 0.85 ? 'Bangladesh' : pick(COUNTRIES.slice(1, -1));
    const created = new Date(Date.now() - Math.floor(rnd() * 400) * 86400000 - Math.floor(rnd() * 86400000));
    const code = String(1700000000000 + Math.floor(rnd() * 99999999999)).slice(0, 13);
    await c.query(
      `insert into profiles(media_center_id, code, gender, full_name, dob, height_cm, marital_status, religion, district, country,
        education, profession, income_range, family_type, father_occupation, siblings, about, partner_expectation, posted_by,
        contact_phone, status, featured, is_demo, views, created_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,true,$23,$24,$24)
       on conflict (code) do nothing`,
      [mc, code, gender, `${first} ${pick(last)}`, dob, height,
        wpick([['Never Married', 85], ['Divorced', 10], ['Widowed', 5]]), religion, pick(DISTRICTS), country,
        pick(EDUCATION.slice(1, 7)), pick(PROFESSIONS.slice(0, -1)), pick(INCOME), pick(FAMILY_TYPES), pick(['Business', 'Retired Govt. Officer', 'Teacher', 'Farmer', 'Private Job', 'Late']),
        `${Math.floor(rnd() * 3)} brother(s), ${Math.floor(rnd() * 3)} sister(s)`, pick(abouts), pick(expectations), pick(POSTED_BY),
        '01700000000', rnd() < 0.92 ? 'verified' : 'pending', rnd() < 0.06, Math.floor(rnd() * 400), created]);
  }
  console.log(`demo profiles: ${want}`);
}
await c.end();
console.log('seed ok');
