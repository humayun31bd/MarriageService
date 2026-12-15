import "server-only";
import { one, q, audit } from "./db";
import { sendSms } from "./sms";

export const MANUAL_METHODS = { bkash: "bKash", nagad: "Nagad" } as const;
export const payNumber = (m: string) => (m === "nagad" ? process.env.NAGAD_NUMBER : process.env.BKASH_NUMBER) || "";
export const sslEnabled = () => !!(process.env.SSLCZ_STORE_ID && process.env.SSLCZ_STORE_PASS);
const sslBase = () => (process.env.SSLCZ_SANDBOX === "0" ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com");
const siteUrl = () => process.env.SITE_URL || "https://marriage.arggbd.com";

/** Mark an order paid and extend the member's plan (stacks on any remaining time). Idempotent. */
export async function activateOrder(orderId: number, actorId: number | null, payload?: unknown) {
  const o = await one<{ id: number; profile_id: number | null; plan: string; duration_days: number; status: string; user_id: number | null; amount_bdt: string }>(
    "update orders set status='paid', paid_at=now(), verified_by=$2, gateway_payload=coalesce($3, gateway_payload) where id=$1 and status in ('pending','failed') returning *",
    [orderId, actorId, payload ? JSON.stringify(payload) : null]);
  if (!o) return false;
  if (o.profile_id) {
    await q(`update profiles set plan=$2,
               plan_expires_at = greatest(coalesce(plan_expires_at, now()), now()) + make_interval(days => $3)
             where id=$1`, [o.profile_id, o.plan, o.duration_days]);
  }
  await audit(actorId, "order_paid", "order", o.id, { amount: o.amount_bdt, plan: o.plan });
  if (o.user_id) {
    const u = await one<{ phone: string | null }>("select phone from users where id=$1", [o.user_id]);
    if (u?.phone) await sendSms(u.phone, `ARGG Marriage Media: payment of Tk ${Number(o.amount_bdt)} received. Your ${o.plan} plan is active for ${o.duration_days} days.`);
  }
  return true;
}

/** Downgrade members whose paid plan has expired. Called by the cron tick. */
export async function expirePlans() {
  const r = await q<{ id: number }>("update profiles set plan='free' where plan <> 'free' and plan_expires_at is not null and plan_expires_at < now() returning id");
  return r.length;
}

/* ---------------- SSLCommerz (cards, mobile banking) ---------------- */
export async function sslInit(order: { id: number; amount_bdt: string | number }, customer: { name: string; phone: string; email?: string | null }) {
  const body = new URLSearchParams({
    store_id: process.env.SSLCZ_STORE_ID!, store_passwd: process.env.SSLCZ_STORE_PASS!,
    total_amount: String(Number(order.amount_bdt)), currency: "BDT", tran_id: `MS${order.id}-${Date.now()}`,
    success_url: `${siteUrl()}/api/pay/ssl?result=success`, fail_url: `${siteUrl()}/api/pay/ssl?result=fail`,
    cancel_url: `${siteUrl()}/api/pay/ssl?result=cancel`, ipn_url: `${siteUrl()}/api/pay/ssl?result=ipn`,
    cus_name: customer.name, cus_email: customer.email || "member@arggbd.com", cus_phone: customer.phone,
    cus_add1: "Bangladesh", cus_city: "Dhaka", cus_country: "Bangladesh", shipping_method: "NO",
    product_name: "Marriage media membership", product_category: "Service", product_profile: "non-physical-goods",
    value_a: String(order.id),
  });
  const r = await fetch(`${sslBase()}/gwprocess/v4/api.php`, { method: "POST", body });
  const j = (await r.json()) as { status: string; GatewayPageURL?: string; failedreason?: string };
  if (j.status !== "SUCCESS" || !j.GatewayPageURL) throw new Error(j.failedreason || "Payment gateway unavailable");
  await q("update orders set gateway_ref=$2 where id=$1", [order.id, body.get("tran_id")]);
  return j.GatewayPageURL;
}

/** Server-side validation of an SSLCommerz val_id. Never trust the browser redirect alone. */
export async function sslValidate(valId: string) {
  const u = new URL(`${sslBase()}/validator/api/validationserverAPI.php`);
  u.search = new URLSearchParams({ val_id: valId, store_id: process.env.SSLCZ_STORE_ID!, store_passwd: process.env.SSLCZ_STORE_PASS!, format: "json" }).toString();
  const j = (await (await fetch(u)).json()) as { status: string; tran_id: string; amount: string; value_a: string; currency: string };
  if (!["VALID", "VALIDATED"].includes(j.status)) return null;
  const o = await one<{ id: number; amount_bdt: string; gateway_ref: string }>("select id, amount_bdt, gateway_ref from orders where id=$1", [parseInt(j.value_a)]);
  if (!o || o.gateway_ref !== j.tran_id || Math.abs(Number(j.amount) - Number(o.amount_bdt)) > 0.5 || j.currency !== "BDT") return null;
  return { orderId: o.id, payload: j };
}
