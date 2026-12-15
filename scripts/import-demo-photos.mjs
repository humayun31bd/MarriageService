// Attach AI-generated (non-real-person) photos to demo profiles by gender.
// Folder layout: <dir>/male/*.jpg|png|webp and <dir>/female/*.jpg|png|webp  (any file names, used in sorted order)
// Replaces each demo profile's current photos. Usage: node scripts/import-demo-photos.mjs <dir>
import pg from 'pg';
import sharp from 'sharp';
import { readdirSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/import-demo-photos.mjs <dir-with-male-and-female>'); process.exit(1); }
const PHOTO_DIR = path.resolve(process.env.STORAGE_DIR || './storage', 'photos');
mkdirSync(PHOTO_DIR, { recursive: true });
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();

for (const gender of ['male', 'female']) {
  const sub = path.join(dir, gender);
  if (!existsSync(sub)) { console.log(`${gender}: no folder, skipped`); continue; }
  const files = readdirSync(sub).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const profiles = (await c.query('select id, code from profiles where is_demo and gender=$1 order by featured desc, id', [gender])).rows;
  let done = 0;
  for (let i = 0; i < Math.min(files.length, profiles.length); i++) {
    const p = profiles[i];
    const key = `${p.code}-ai-${Date.now().toString(36)}.jpg`;
    try {
      await sharp(path.join(sub, files[i]), { failOn: 'error' }).rotate().resize(1000, 1000, { fit: 'cover', position: 'attention' }).jpeg({ quality: 85 }).toFile(path.join(PHOTO_DIR, key));
    } catch (e) { console.warn(`skip ${files[i]}: ${e.message}`); continue; }
    const old = await c.query('delete from profile_photos where profile_id=$1 returning storage_key, watermarked_key', [p.id]);
    for (const r of old.rows) for (const k of [r.storage_key, r.watermarked_key]) if (k) { try { unlinkSync(path.join(PHOTO_DIR, path.basename(k))); } catch {} }
    await c.query("insert into profile_photos(profile_id, storage_key, is_main, status) values ($1,$2,true,'approved')", [p.id, key]);
    await c.query('update profiles set photo_key=$1 where id=$2', [key, p.id]);
    done++;
  }
  console.log(`${gender}: ${files.length} files, ${profiles.length} demo profiles, ${done} photos set`);
}
await c.end();
