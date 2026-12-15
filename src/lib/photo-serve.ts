import "server-only";
import { getSession } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { canSeePhotos, readPhoto, makeWatermark } from "@/lib/photos";

type Photo = { id: number; profile_id: number; storage_key: string; watermarked_key: string | null; status: string };
type Owner = { id: number; user_id: number | null; photo_visibility: string; status: string; country: string | null };

const HIDDEN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f5f5f4"/><circle cx="32" cy="24" r="11" fill="#d6d3d1"/><path d="M11 60c0-13 9-21 21-21s21 8 21 21z" fill="#d6d3d1"/><text x="32" y="58" font-size="5" text-anchor="middle" fill="#78716c" font-family="sans-serif">Photo private</text></svg>`;
const hidden = () => new Response(HIDDEN_SVG, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, no-store" } });

/** Serve a photo with access control and watermark for other members. Private, short cache, no download hint. */
export async function servePhoto(photo: Photo | undefined) {
  if (!photo) return new Response("Not found", { status: 404 });
  const s = await getSession();
  const owner = await one<Owner>("select id, user_id, photo_visibility, status, country from profiles where id=$1", [photo.profile_id]);
  if (!owner) return new Response("Not found", { status: 404 });
  const access = await canSeePhotos(s, owner);
  const isOwnerOrStaff = !!s && (s.role !== "member" || owner.user_id === s.uid);
  if (!access.ok || (photo.status !== "approved" && !isOwnerOrStaff)) return hidden();
  let key = photo.storage_key;
  if (access.watermark) {
    if (!photo.watermarked_key) {
      const wm = await makeWatermark(photo.storage_key).catch(() => null);
      if (wm) await q("update profile_photos set watermarked_key=$1 where id=$2", [wm, photo.id]);
      photo.watermarked_key = wm;
    }
    if (!photo.watermarked_key) return hidden();
    key = photo.watermarked_key;
  }
  const buf = await readPhoto(key);
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=300", "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex",
    },
  });
}
