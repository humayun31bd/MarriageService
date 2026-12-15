import { q, one } from "@/lib/db";
import { loadMember, MemberNav } from "@/components/MemberNav";
import { SimpleForm } from "@/components/Forms";
import { placeOrderAction, deleteAccountAction } from "@/app/member-actions";
import { MANUAL_METHODS, payNumber, sslEnabled } from "@/lib/payments";

export const metadata = { title: "My plan | ARGG Marriage Media", robots: { index: false } };
export const dynamic = "force-dynamic";

const inp = "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm";
const PERKS: Record<string, string> = { free: "Daily suggestions (basic quota)", silver: "More daily suggestions and priority support", gold: "Most daily suggestions, priority matching and assisted service" };

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ paid?: string; err?: string }> }) {
  const p = await loadMember();
  const sp = await searchParams;
  const cur = await one<{ plan: string; plan_expires_at: Date | null }>("select plan, plan_expires_at from profiles where id=$1", [p.id]);
  const pkgs = await q<{ id: number; name: string; description: string; price_bdt: string; duration_days: number; plan: string; region: string; quota: number | null }>(
    `select k.*, r.quota from packages k left join suggestion_rules r on r.media_center_id=k.media_center_id and r.plan=k.plan
     where k.active and k.price_bdt > 0 order by k.region, k.sort`);
  const orders = await q<{ id: number; amount_bdt: string; method: string; trx_id: string | null; status: string; created_at: Date; plan: string }>(
    "select id, amount_bdt, method, trx_id, status, created_at, plan from orders where profile_id=$1 order by id desc limit 20", [p.id]);
  const methods = Object.entries(MANUAL_METHODS).filter(([m]) => payNumber(m));
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/plan" />
      <h1 className="text-2xl font-bold text-rose-800">My plan</h1>
      {sp.paid && <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Payment successful. Your plan is active.</p>}
      {sp.err && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">Payment {sp.err}. You have not been charged for a plan. Please try again.</p>}
      <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
        <p className="text-sm text-stone-600">Current plan</p>
        <p className="text-xl font-bold capitalize text-rose-800">{cur?.plan}</p>
        <p className="text-sm text-stone-600">{PERKS[cur?.plan ?? "free"]}{cur?.plan_expires_at && ` · valid until ${new Date(cur.plan_expires_at).toLocaleDateString("en-GB")}`}</p>
      </div>

      <section className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-rose-100">
        <h2 className="font-semibold text-rose-800">Upgrade or renew</h2>
        <SimpleForm action={placeOrderAction} submit="Submit payment" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {pkgs.map((k) => (
              <label key={k.id} className="flex cursor-pointer gap-3 rounded-lg border border-stone-200 p-3 has-[:checked]:border-rose-600 has-[:checked]:bg-rose-50">
                <input type="radio" name="package_id" value={k.id} required className="mt-1" />
                <span className="text-sm"><b>{k.name}</b> · ৳{Number(k.price_bdt).toLocaleString("en-US")} / {k.duration_days} days<br />
                  <span className="text-stone-600">{k.quota ? `${k.quota} suggestions per day. ` : ""}{k.description}</span>{k.region === "abroad" && <span className="text-xs text-sky-700"> (for Bangladeshis abroad)</span>}</span>
              </label>
            ))}
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Payment method</legend>
            {methods.map(([m, label]) => (
              <label key={m} className="flex items-start gap-2 text-sm"><input type="radio" name="method" value={m} required className="mt-1" />
                <span><b>{label}</b>: &quot;Send Money&quot; the package amount to <b>{payNumber(m)}</b> (personal), then enter the Transaction ID below.</span></label>
            ))}
            {sslEnabled() && <label className="flex items-center gap-2 text-sm"><input type="radio" name="method" value="sslcommerz" required /> <b>Card / online banking</b> (SSLCommerz, instant activation)</label>}
            {methods.length === 0 && !sslEnabled() && <p className="text-sm text-stone-600">Online payment is being set up. Please pay at our office or call us. Staff will activate your plan.</p>}
          </fieldset>
          {methods.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="trx_id" placeholder="Transaction ID (e.g. 9AB3CD4EF5)" className={inp} />
              <input name="payer_phone" placeholder="Number you paid from" className={inp} />
            </div>
          )}
        </SimpleForm>
      </section>

      {orders.length > 0 && (
        <section className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
          <h2 className="mb-2 font-semibold text-rose-800">Payment history</h2>
          <table className="w-full text-sm"><tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t"><td className="py-1">{new Date(o.created_at).toLocaleDateString("en-GB")}</td><td className="capitalize">{o.plan}</td><td>৳{Number(o.amount_bdt)}</td><td>{o.method}{o.trx_id && ` · ${o.trx_id}`}</td>
                <td><span className={`rounded px-2 py-0.5 text-xs ${o.status === "paid" ? "bg-emerald-100 text-emerald-800" : o.status === "pending" ? "bg-amber-100 text-amber-900" : "bg-stone-100"}`}>{o.status === "pending" ? "verifying" : o.status}</span></td></tr>
            ))}
          </tbody></table>
        </section>
      )}

      <section className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-rose-100">
        <h2 className="font-semibold text-rose-800">My data</h2>
        <p className="text-sm text-stone-600">Download everything we store about you, or permanently delete your account.</p>
        <a href="/api/me/export" className="inline-block rounded-md bg-stone-800 px-4 py-2 text-sm font-semibold text-white">Download my data (JSON)</a>
        <details className="rounded-md bg-red-50 p-3 ring-1 ring-red-200">
          <summary className="cursor-pointer text-sm font-semibold text-red-800">Delete my account</summary>
          <div className="mt-3">
            <SimpleForm action={deleteAccountAction} submit="Permanently delete">
              <p className="text-sm text-red-800">This removes your profile, photos, preferences, interests and chats. It cannot be undone. Paid plans are not refunded.</p>
              <input name="reason" placeholder="Reason (optional, e.g. got married!)" className={inp} />
              <input name="confirm" placeholder="Type DELETE" required className={inp} />
            </SimpleForm>
          </div>
        </details>
      </section>
    </main>
  );
}
