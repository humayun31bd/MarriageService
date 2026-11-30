import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSession } from "@/lib/auth";
import { one } from "@/lib/db";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Photos are private: only signed-in members and staff can load them.
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const s = await getSession();
  if (!s) return new Response("Login required", { status: 401 });
  const { code } = await params;
  const p = await one<{ photo_key: string | null; status: string; user_id: number | null }>("select photo_key, status, user_id from profiles where code=$1", [code]);
  if (!p?.photo_key) return new Response("Not found", { status: 404 });
  const staff = s.role !== "member";
  if (!staff && p.status !== "verified" && p.user_id !== s.uid) return new Response("Not found", { status: 404 });
  const file = path.resolve(process.env.STORAGE_DIR || "./storage", "photos", path.basename(p.photo_key));
  const buf = await readFile(file).catch(() => null);
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: { "Content-Type": TYPES[p.photo_key.split(".").pop()!] ?? "application/octet-stream", "Cache-Control": "private, max-age=300", "Content-Disposition": "inline" },
  });
}
