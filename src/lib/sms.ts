import "server-only";
import { q, one } from "./db";

/** Normalize Bangladeshi mobile numbers to 01XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(raw: string) {
  let d = raw.replace(/[^\d]/g, "");
  if (d.startsWith("880")) d = d.slice(2);
  else if (d.startsWith("88")) d = d.slice(2);
  if (/^1[3-9]\d{8}$/.test(d)) d = "0" + d;
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
}

/**
 * Send an SMS. Uses BulkSMSBD-compatible HTTP API when SMS_API_KEY is set
 * (SMS_API_URL, SMS_API_KEY, SMS_SENDER_ID). Without a provider the message is
 * stored in the outbox as "no_provider" so staff can read it from the admin panel.
 */
export async function sendSms(phone: string, body: string) {
  const key = process.env.SMS_API_KEY;
  if (!key) {
    await q("insert into sms_outbox(phone, body, status) values ($1,$2,'no_provider')", [phone, body]);
    return false;
  }
  const url = new URL(process.env.SMS_API_URL || "https://bulksmsbd.net/api/smsapi");
  url.searchParams.set("api_key", key);
  url.searchParams.set("type", "text");
  url.searchParams.set("number", "88" + phone);
  url.searchParams.set("senderid", process.env.SMS_SENDER_ID || "");
  url.searchParams.set("message", body);
  let status = "sent", resp = "";
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    resp = (await r.text()).slice(0, 500);
    if (!r.ok) status = "failed";
  } catch (e) {
    status = "failed";
    resp = String(e).slice(0, 500);
  }
  await q("insert into sms_outbox(phone, body, status, provider_response) values ($1,$2,$3,$4)", [phone, status === "sent" ? body.replace(/\d{6}/, "******") : body, status, resp]);
  return status === "sent";
}

/** Fixed-window rate limit stored in Postgres. Returns true if allowed. */
export async function rateLimit(key: string, max: number, windowSec: number) {
  const r = await one<{ count: number }>(
    `insert into rate_limits(key, window_start, count) values ($1, now(), 1)
     on conflict (key) do update set
       count = case when rate_limits.window_start < now() - make_interval(secs => $2) then 1 else rate_limits.count + 1 end,
       window_start = case when rate_limits.window_start < now() - make_interval(secs => $2) then now() else rate_limits.window_start end
     returning count`, [key, windowSec]);
  return (r?.count ?? 1) <= max;
}
