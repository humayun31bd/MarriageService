import Link from "next/link";
import { q } from "@/lib/db";
import { adminResolveReportAction } from "@/app/admin-actions";

export default async function ReportsAdmin() {
  const reports = await q<{ id: number; reason: string; status: string; resolution: string | null; created_at: Date; reporter: string; reported: string; reported_id: number; conversation_id: number | null; prior: string }>(
    `select r.id, r.reason, r.status, r.resolution, r.created_at, a.code reporter, b.code reported, b.id reported_id, r.conversation_id,
            (select count(*) from reports x where x.reported_profile = r.reported_profile) prior
     from reports r join profiles a on a.id = r.reporter_profile join profiles b on b.id = r.reported_profile
     order by r.status='open' desc, r.id desc limit 100`);
  const convs = await q<{ id: number; a: string; b: string; state: string; n: string; last: Date | null; released: boolean }>(
    `select c.id, pa.code a, pb.code b, c.state, (select count(*) from messages m where m.conversation_id=c.id) n, c.last_message_at last, c.contact_released released
     from conversations c join profiles pa on pa.id=c.profile_a join profiles pb on pb.id=c.profile_b order by coalesce(c.last_message_at, c.created_at) desc limit 50`);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports & chats</h1>
      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Reports</h2>
        {reports.length === 0 && <p className="text-sm text-stone-500">No reports.</p>}
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className={`rounded border p-3 text-sm ${r.status === "open" ? "border-red-300 bg-red-50" : ""}`}>
              <p><b>{r.reporter}</b> reported <Link href={`/admin/profiles/${r.reported_id}`} className="font-semibold underline">{r.reported}</Link> ({r.prior} total) · {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} · <b>{r.status}</b></p>
              <p className="my-1 whitespace-pre-wrap">{r.reason}</p>
              {r.conversation_id && <Link href={`/admin/conversations/${r.conversation_id}`} className="underline">Read conversation</Link>}
              {r.status === "open" ? (
                <form action={adminResolveReportAction} className="mt-2 flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input name="resolution" placeholder="Note" className="rounded border px-2 py-1" />
                  {[["dismiss", "Dismiss"], ["reopen_chat", "Dismiss + reopen chat"], ["warn", "Warned member"], ["pause_profile", "Pause reported profile"]].map(([v, l]) => (
                    <button key={v} name="action" value={v} className="rounded bg-stone-800 px-2 py-1 text-white">{l}</button>
                  ))}
                </form>
              ) : <p className="text-xs text-stone-500">Resolution: {r.resolution}</p>}
            </div>
          ))}
        </div>
      </section>
      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Recent conversations</h2>
        <table className="w-full text-sm"><tbody>
          {convs.map((c) => <tr key={c.id} className="border-t"><td className="py-1">{c.a} ↔ {c.b}</td><td>{c.state}</td><td>{c.n} msgs</td><td>{c.released ? "contacts released" : ""}</td><td><Link href={`/admin/conversations/${c.id}`} className="underline">open</Link></td></tr>)}
        </tbody></table>
      </section>
    </div>
  );
}
