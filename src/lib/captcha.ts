import "server-only";

/** Verify a Cloudflare Turnstile token. Passes when captcha is not configured (TURNSTILE_SECRET unset). */
export async function captchaOk(f: FormData, ip?: string) {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return true;
  const token = String(f.get("cf-turnstile-response") ?? "");
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    return ((await r.json()) as { success: boolean }).success === true;
  } catch {
    return false;
  }
}
