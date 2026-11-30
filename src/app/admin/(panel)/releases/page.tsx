import Link from "next/link";
import { q, one } from "@/lib/db";

export default async function Releases() {
  const rows = await q<{ id: number; created_at: Date; to_name: string; to_phone: string; fee_bdt: string; note: string | null; code: string; pid: number; full_name: string; staff: string | null }>(
    `select r.*, p.code, p.id pid, p.full_name, u.name staff from contact_releases r join profiles p on p.id = r.profile_id
     left join users u on u.id = r.released_by order by r.created_at desc limit 300`);
  const sum = await one<{ n: string; fee: string; month: string }>(
    "select count(*) n, coalesce(sum(fee_bdt),0) fee, coalesce(sum(fee_bdt) filter (where created_at > date_trunc('month', now())),0) month from contact_releases");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Contact releases</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {[["Total releases", sum?.n], ["Fees collected (all time)", `৳${Number(sum?.fee ?? 0).toLocaleString()}`], ["Fees this month", `৳${Number(sum?.month ?? 0).toLocaleString()}`]].map(([l, v]) => (
          <div key={l} className="rounded-xl bg-white p-4 ring-1 ring-stone-200"><div className="text-sm text-stone-500">{l}</div><div className="text-2xl font-bold">{v}</div></div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-stone-50 text-left text-stone-600"><tr><th className="p-2">Date</th><th>Profile</th><th>Released to</th><th>Phone</th><th>Fee</th><th>Note</th><th>By</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-stone-500">No releases yet. Release contacts from the Inquiries page.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone-100">
                <td className="whitespace-nowrap p-2">{new Date(r.created_at).toLocaleString()}</td>
                <td><Link href={`/admin/profiles/${r.pid}`} className="text-rose-700 underline">{r.full_name}</Link> <span className="font-mono text-xs text-stone-500">{r.code}</span></td>
                <td>{r.to_name}</td><td>{r.to_phone}</td><td>৳{Number(r.fee_bdt).toLocaleString()}</td><td>{r.note}</td><td>{r.staff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
