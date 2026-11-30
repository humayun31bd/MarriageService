import { one } from "@/lib/db";
import { servePhoto } from "@/lib/photo-serve";

// Main photo of a profile (used by list cards).
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const photo = await one<{ id: number; profile_id: number; storage_key: string; watermarked_key: string | null; status: string }>(
    `select ph.* from profile_photos ph join profiles p on p.id = ph.profile_id
     where p.code=$1 and ph.status='approved' order by ph.is_main desc, ph.id limit 1`, [code]);
  return servePhoto(photo);
}
