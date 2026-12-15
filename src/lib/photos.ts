import "server-only";
import { mkdir, writeFile, unlink, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { one } from "./db";
import type { Session } from "./auth";

export const PHOTO_DIR = () => path.resolve(process.env.STORAGE_DIR || "./storage", "photos");
export const MAX_PHOTOS = 6;
export const MIN_PHOTOS = 3;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Validate and store an uploaded photo. Re-encodes to JPEG (strips EXIF/GPS metadata). */
export async function storeUpload(prefix: string, file: File) {
  if (file.size > 5 * 1024 * 1024) throw new Error("Each photo must be under 5 MB.");
  if (!EXT[file.type]) throw new Error("Photos must be JPEG, PNG or WebP.");
  await mkdir(PHOTO_DIR(), { recursive: true });
  const key = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const buf = await sharp(Buffer.from(await file.arrayBuffer()), { failOn: "error" })
    .rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer()
    .catch(() => { throw new Error("That file is not a valid image."); });
  await writeFile(path.join(PHOTO_DIR(), key), buf);
  return key;
}

/** Create the watermarked copy that other members see. */
export async function makeWatermark(key: string) {
  const src = path.join(PHOTO_DIR(), path.basename(key));
  const img = sharp(src);
  const { width = 800, height = 800 } = await img.metadata();
  const fs = Math.max(18, Math.round(width / 18));
  const svg = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <style>.t{fill:rgba(255,255,255,0.45);font:bold ${fs}px sans-serif}</style>
    ${Array.from({ length: 4 }, (_, i) => `<text x="${width * 0.08}" y="${(height / 4) * (i + 0.6)}" class="t" transform="rotate(-20 ${width / 2} ${height / 2})">marriage.arggbd.com</text>`).join("")}
  </svg>`);
  const out = `wm-${path.basename(key)}`;
  await img.composite([{ input: svg }]).jpeg({ quality: 80 }).toFile(path.join(PHOTO_DIR(), out));
  return out;
}

export async function removeFile(key: string | null | undefined) {
  if (key) await unlink(path.join(PHOTO_DIR(), path.basename(key))).catch(() => {});
}

export async function readPhoto(key: string) {
  return readFile(path.join(PHOTO_DIR(), path.basename(key))).catch(() => null);
}

/** Who may see a member's photos: owner, staff, and other members according to the owner's visibility choice. */
export async function canSeePhotos(s: Session | null, owner: { id: number; user_id: number | null; photo_visibility: string; status: string; country: string | null }) {
  // Unclaimed Bangladeshi profiles (entered by staff, no member account) have free public photos, watermarked.
  if (!owner.user_id && owner.country === "Bangladesh" && owner.status === "verified") return { ok: true, watermark: !s || s.role === "member" };
  if (!s) return { ok: false, watermark: true };
  if (s.role !== "member") return { ok: true, watermark: false };
  if (owner.user_id === s.uid) return { ok: true, watermark: false };
  if (owner.status !== "verified" || owner.photo_visibility === "staff") return { ok: false, watermark: true };
  const viewer = await one<{ id: number; status: string }>("select id, status from profiles where user_id=$1", [s.uid]);
  if (owner.photo_visibility === "members") return { ok: true, watermark: true };
  if (!viewer) return { ok: false, watermark: true };
  const mutual = await one(
    `select 1 from interests where action='interested' and status='accepted' and
       ((from_profile=$1 and to_profile=$2) or (from_profile=$2 and to_profile=$1))`, [viewer.id, owner.id]);
  return { ok: !!mutual, watermark: true };
}

/** Keep profiles.photo_key in sync with the approved main photo (used for list cards). */
export async function syncMainPhoto(profileId: number) {
  const main = await one<{ storage_key: string }>(
    "select storage_key from profile_photos where profile_id=$1 and status='approved' order by is_main desc, id limit 1", [profileId]);
  await one("update profiles set photo_key=$1 where id=$2 returning id", [main?.storage_key ?? null, profileId]);
}
