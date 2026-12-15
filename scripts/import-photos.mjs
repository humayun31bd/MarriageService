// Bulk-import real profile photos. File name = profile code, extra photos with a suffix:
//   1726942315697.jpg (main), 1726942315697_2.jpg, 1726942315697 (3).png ...  Optional subfolders allowed.
// Usage: node scripts/import-photos.mjs <folder> [--replace] [--dry]
// Needs DATABASE_URL and STORAGE_DIR. Photos are re-encoded (EXIF stripped), approved, first becomes main.
import pg from 'pg';
import sharp from 'sharp';
import { readdirSync, statSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const [dir, ...flags] = process.argv.slice(2);
if (!dir) { console.error('usage: node scripts/import-photos.mjs <folder> [--replace] [--dry]'); process.exit(1); }
const REPLACE = flags.includes('--replace'), DRY = flags.includes('--dry');
const PHOTO_DIR = path.resolve(process.env.STORAGE_DIR || './storage', 'photos');
const MAX = 6;
mkdirSync(PHOTO_DIR, { recursive: true });

const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const codes = new Map((await db.query('select id, code from profiles')).rows.map((r) => [r.code.toUpperCase(), r.id]));

// Group files per profile: exact code first, else strip a trailing "_2", "-2", " (2)" suffix.
const groups = new Map(), unmatched = [];
for (const f of files) {
  const base = path.parse(f).name.trim().toUpperCase();
  const code = codes.has(base) ? base : base.replace(/(\s*\(\d+\)|[\s_-]+\d{1,2})$/, '');
  const id = codes.get(code);
  if (!id) { unmatched.push(path.basename(f)); continue; }
  if (!groups.has(id)) groups.set(id, { code, files: [] });
  groups.get(id).files.push(f);
}

let added = 0, failed = 0;
for (const [id, g] of groups) {
  // Exact-name file is the main photo.
  g.files.sort((a, b) => (path.parse(a).name.toUpperCase() === g.code ? -1 : path.parse(b).name.toUpperCase() === g.code ? 1 : a.localeCompare(b)));
  if (DRY) { console.log(`${g.code}: ${g.files.length} photo(s)`); continue; }
  if (REPLACE) await db.query('delete from profile_photos where profile_id=$1', [id]);
  const have = Number((await db.query('select count(*) c from profile_photos where profile_id=$1', [id])).rows[0].c);
  const hasMain = (await db.query('select 1 from profile_photos where profile_id=$1 and is_main and status=$2', [id, 'approved'])).rowCount > 0;
  let first = !hasMain;
  for (const f of g.files.slice(0, Math.max(0, MAX - have))) {
    try {
      const key = `${g.code}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      await sharp(f, { failOn: 'error' }).rotate().resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toFile(path.join(PHOTO_DIR, key));
      await db.query("insert into profile_photos(profile_id, storage_key, is_main, status) values ($1,$2,$3,'approved')", [id, key, first]);
      first = false; added++;
    } catch (e) { failed++; console.warn(`skip ${path.basename(f)}: ${e.message}`); }
  }
  await db.query(`update profiles set photo_key=(select storage_key from profile_photos where profile_id=$1 and status='approved' order by is_main desc, id limit 1) where id=$1`, [id]);
}
await db.end();
console.log(`files ${files.length}, profiles matched ${groups.size}, photos added ${added}, failed ${failed}, unmatched ${unmatched.length}`);
if (unmatched.length) console.log('unmatched:', unmatched.slice(0, 30).join(', ') + (unmatched.length > 30 ? ' ...' : ''));
