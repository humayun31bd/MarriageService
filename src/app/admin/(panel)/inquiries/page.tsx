import Link from "next/link";
import { q } from "@/lib/db";
import { adminInquiryHandledAction, adminReleaseContactAction } from "@/app/actions";

const inp = "rounded border border-stone-300 px-2 py-1 text-xs";

export default async function Inquiries({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const sp = await searchParams;
  const rows = await q<{ id: number; name: string; phone: string; email: string | null; message: string; handled: boolean; created_at: Date; code: string | null; pid: number | null; released: string }>(
    `select i.*, p.code, p.id pid, (select count(*) from contact_releases r where r.inquiry_id = i.id) released
     from inquiries i left join profiles p on p.id = i.profile_id ${sp.all ? "" : "where not i.handled"} order by i.created_at desc limit 200`);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Inquiries</h1>
        <Link href={sp.all ? "/admin/inquiries" : "/admin/inquiries?all=1"} className="text-sm text-rose-700 underline">{sp.all ? "Show open only" : "Show all"}</Link>
      </div>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="bg-stone-50 text-left text-stone-600"><tr><th className="p-2">Date</th><th>Name</th><th>Phone</th><th>About profile</th><th>Message</th><th>Release contact</th><th></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-stone-500">No inquiries.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className={`border-t border-stone-100 align-top ${r.handled ? "text-stone-400" : ""}`}>
                <td className="whitespace-nowrap p-2">{new Date(r.created_at).toLocaleString()}</td>
                <td className="py-2 font-medium">{r.name}{r.email && <div className="text-xs font-normal text-stone-500">{r.email}</div>}</td>
                <td className="py-2"><a href={`tel:${r.phone}`} className="text-rose-700">{r.phone}</a></td>
                <td className="py-2">{r.pid ? <Link href={`/admin/profiles/${r.pid}`} className="font-mono text-xs text-rose-700 underline">{r.code}</Link> : "General"}</td>
                <td className="max-w-xs py-2"><span className="line-clamp-3" title={r.message}>{r.message}</span></td>
                <td className="py-2">
                  {r.pid ? (Number(r.released) > 0 ? <span className="text-xs text-emerald-700">✓ Released</span> : (
                    <form action={adminReleaseContactAction} className="flex flex-wrap gap-1">
                      <input type="hidden" name="profile_id" value={r.pid} />
                      <input type="hidden" name="inquiry_id" value={r.id} />
                      <input type="hidden" name="to_name" value={r.name} />
                      <input type="hidden" name="to_phone" value={r.phone} />
                      <input name="fee_bdt" type="number" placeholder="Fee ৳" className={`${inp} w-20`} />
                      <input name="note" placeholder="Note" className={`${inp} w-28`} />
                      <button className="rounded bg-emerald-700 px-2 py-1 text-xs text-white">Release</button>
                    </form>
                  )) : "-"}
                </td>
                <td className="py-2 pr-2 text-right">
                  <form action={adminInquiryHandledAction}><input type="hidden" name="id" value={r.id} /><button className="rounded bg-stone-800 px-2 py-0.5 text-xs text-white">{r.handled ? "Reopen" : "Mark handled"}</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-stone-500">Release contact only after both families agree. Each release is recorded with fee and staff name under Contact releases.</p>
    </div>
  );
}
