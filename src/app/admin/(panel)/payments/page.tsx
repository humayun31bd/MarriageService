import Link from "next/link";
import { q, one } from "@/lib/db";
import { adminOrderAction, adminRecordPaymentAction } from "@/app/admin-actions";

const inp = "rounded border px-2 py-1.5 text-sm";

export default async function PaymentsAdmin({ searchParams }: { searchParams: Promise<{ recorded?: string; err?: string; status?: string }> }) {
  const sp = await searchParams;
  const status = sp.status ?? "pending";
  const orders = await q<{ id: number; code: string | null; profile_id: number | null; plan: string; amount_bdt: string; method: string; trx_id: string | null; payer_phone: string | null; status: string; created_at: Date; note: string | null; pkg: string | null }>(
    `select o.*, p.code, k.name pkg from orders o left join profiles p on p.id=o.profile_id left join packages k on k.id=o.package_id
     where ($1 = 'all' or o.status = $1) order by o.id desc limit 200`, [status]);
  const sum = await one<{ d30: string; today: string; pending: string; active: string }>(
    `select coalesce(sum(amount_bdt) filter (where status='paid' and paid_at > now() - interval '30 days'),0) d30,
            coalesce(sum(amount_bdt) filter (where status='paid' and paid_at::date = current_date),0) today,
            count(*) filter (where status='pending') pending,
            (select count(*) from profiles where plan <> 'free') active from orders`);
  const pkgs = await q<{ id: number; name: string; price_bdt: string }>("select id, name, price_bdt from packages where active and price_bdt > 0 order by region, sort");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Payments</h1>
      {sp.recorded && <p className="rounded bg-emerald-50 p-2 text-sm">Payment recorded and plan activated.</p>}
      {sp.err && <p className="rounded bg-red-50 p-2 text-sm text-red-700">Profile or package not found.</p>}
      <section className="grid gap-3 sm:grid-cols-4">
        {[["Revenue today", `৳${Number(sum?.today).toLocaleString()}`], ["Revenue 30 days", `৳${Number(sum?.d30).toLocaleString()}`], ["Waiting verification", sum?.pending], ["Paid members", sum?.active]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-white p-3 shadow-sm"><p className="text-xs text-stone-500">{l}</p><p className="text-xl font-bold">{v}</p></div>
        ))}
      </section>
      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Record office payment (cash / bank)</h2>
        <form action={adminRecordPaymentAction} className="flex flex-wrap gap-2">
          <input name="code" required placeholder="Profile ID" className={inp} />
          <select name="package_id" required className={inp}>{pkgs.map((k) => <option key={k.id} value={k.id}>{k.name} ৳{Number(k.price_bdt)}</option>)}</select>
          <input name="amount" type="number" placeholder="Amount (default: price)" className={inp} />
          <select name="method" className={inp}><option value="cash">Cash</option><option value="bank">Bank</option><option value="bkash">bKash</option><option value="nagad">Nagad</option></select>
          <input name="trx_id" placeholder="Receipt / Trx ID" className={inp} />
          <input name="note" placeholder="Note" className={inp} />
          <button className="rounded bg-stone-800 px-3 py-1.5 text-sm text-white">Record and activate</button>
        </form>
      </section>
      <div className="flex gap-2 text-sm">{["pending", "paid", "rejected", "all"].map((s) => <Link key={s} href={`?status=${s}`} className={`rounded px-3 py-1 ${status === s ? "bg-rose-700 text-white" : "bg-white"}`}>{s}</Link>)}</div>
      <section className="overflow-x-auto rounded-lg bg-white p-4 shadow-sm">
        <table className="w-full text-sm">
          <thead className="text-left text-stone-500"><tr><th>Date</th><th>Profile</th><th>Package</th><th>Amount</th><th>Method</th><th>Trx ID</th><th>Paid from</th><th>Status</th><th /></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t align-top">
                <td className="py-1.5">{new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</td>
                <td>{o.profile_id ? <Link href={`/admin/profiles/${o.profile_id}`} className="underline">{o.code}</Link> : "deleted"}</td>
                <td>{o.pkg} <span className="text-xs capitalize text-stone-500">({o.plan})</span></td>
                <td>৳{Number(o.amount_bdt)}</td><td>{o.method}</td><td className="font-mono">{o.trx_id}</td><td>{o.payer_phone}</td><td>{o.status}</td>
                <td className="whitespace-nowrap">{o.status === "pending" && o.method !== "sslcommerz" && (
                  <form action={adminOrderAction} className="flex gap-1">
                    <input type="hidden" name="id" value={o.id} />
                    <button name="action" value="approve" className="rounded bg-emerald-600 px-2 py-1 text-xs text-white">Verified, activate</button>
                    <input name="note" placeholder="reject reason" className="w-28 rounded border px-1 text-xs" />
                    <button name="action" value="reject" className="rounded bg-red-600 px-2 py-1 text-xs text-white">Reject</button>
                  </form>
                )}{o.note && <p className="text-xs text-stone-500">{o.note}</p>}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td className="py-2 text-stone-500">No orders.</td></tr>}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-stone-500">Check each Transaction ID and amount in the bKash/Nagad merchant app before activating.</p>
      </section>
    </div>
  );
}
