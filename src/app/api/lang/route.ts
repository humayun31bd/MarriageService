export async function GET(req: Request) {
  const u = new URL(req.url);
  const lang = u.searchParams.get("l") === "bn" ? "bn" : "en";
  const base = process.env.NEXT_PUBLIC_SITE_URL || u.origin;
  let back = "/";
  try {
    const ref = new URL(req.headers.get("referer") || "/", base);
    if (ref.origin === new URL(base).origin) back = ref.pathname + ref.search;
  } catch {}
  return new Response(null, {
    status: 303,
    headers: { Location: new URL(back, base).toString(), "Set-Cookie": `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax` },
  });
}
