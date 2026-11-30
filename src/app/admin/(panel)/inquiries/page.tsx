import Link from "next/link";
import { q } from "@/lib/db";
import { adminInquiryHandledAction } from "@/app/actions";

export default async function Inquiries({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const sp = await searchParams;
  const rows = await q<{ id: number; name: string; phone: string; email: string | null; message: string; handled: boolean; created_at: Date; code: string | null; pid: number | null }>(
    `select i.*, p.code, p.id pid from inquiries i left join profiles p on p.id = i.profile_id ${sp.all ? "" : "where not i.handled"} order by i.created_at desc limit 200`);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Inquiries</h1>
        <Link href={sp.all ? "/admin/inquiries" : "/admin/inquiries?all=1"} className="text-sm text-rose-700 underline">{sp.all ? "Show open only" : "Show all"}</Link>
      </div>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-stone-50 text-left text-stone-600"><tr><th className="p-2">Date</th><th>Name</th><th>Phone</th><th>Email</th><th>About profile</th><th>Message</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-stone-500">No inquiries.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className={`border-t border-stone-100 ${r.handled ? "text-stone-400" : ""}`}>
                <td className="whitespace-nowrap p-2">{new Date(r.created_at).toLocaleString()}</td>
                <td className="font-medium">{r.name}</td>
                <td><a href={`tel:${r.phone}`} className="text-rose-700">{r.phone}</a></td>
                <td>{r.email}</td>
                <td>{r.pid ? <Link href={`/admin/profiles/${r.pid}`} className="font-mono text-xs text-rose-700 underline">{r.code}</Link> : "General"}</td>
                <td className="max-w-xs truncate" title={r.message}>{r.message}</td>
                <td className="pr-2 text-right">
                  <form action={adminInquiryHandledAction}><input type="hidden" name="id" value={r.id} /><button className="rounded bg-stone-800 px-2 py-0.5 text-xs text-white">{r.handled ? "Reopen" : "Mark handled"}</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
