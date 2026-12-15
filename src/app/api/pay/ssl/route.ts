import { redirect } from "next/navigation";
import { activateOrder, sslValidate } from "@/lib/payments";
import { q } from "@/lib/db";

// SSLCommerz posts form data to success/fail/cancel/ipn URLs.
export async function POST(req: Request) {
  const result = new URL(req.url).searchParams.get("result");
  const f = await req.formData().catch(() => new FormData());
  const valId = String(f.get("val_id") ?? "");
  const orderId = parseInt(String(f.get("value_a") ?? "")) || 0;
  if ((result === "success" || result === "ipn") && valId) {
    const v = await sslValidate(valId);
    if (v) {
      await activateOrder(v.orderId, null, v.payload);
      if (result === "ipn") return new Response("OK");
      redirect("/dashboard/plan?paid=1");
    }
  }
  if (orderId && (result === "fail" || result === "cancel")) await q("update orders set status=$2 where id=$1 and status='pending'", [orderId, result === "fail" ? "failed" : "cancelled"]);
  if (result === "ipn") return new Response("IGNORED");
  redirect(`/dashboard/plan?err=${result === "cancel" ? "cancelled" : "failed"}`);
}
