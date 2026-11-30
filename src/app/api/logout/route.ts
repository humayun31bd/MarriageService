import { destroySession } from "@/lib/auth";

export async function POST(req: Request) {
  await destroySession();
  return Response.redirect(new URL("/", process.env.NEXT_PUBLIC_SITE_URL || req.url), 303);
}
