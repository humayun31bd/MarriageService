import { one } from "@/lib/db";
import { servePhoto } from "@/lib/photo-serve";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await one<{ id: number; profile_id: number; storage_key: string; watermarked_key: string | null; status: string }>(
    "select * from profile_photos where id=$1", [parseInt(id) || 0]);
  return servePhoto(photo);
}
