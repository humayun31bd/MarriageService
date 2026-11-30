import Link from "next/link";
import { q } from "@/lib/db";
import { adminCreateSlotsAction, adminDeleteSlotAction, adminBookInterviewAction } from "@/app/admin-actions";

const fmt = (d: Date) => new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const inp = "rounded-md border border-stone-300 px-2 py-1.5 text-sm";

export default async function AdminInterviews({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const sp = await searchParams;
  const upcoming = await q<{ id: number; scheduled_at: Date; mode: string; code: string; full_name: string; contact_phone: string }>(
    `select i.id, i.scheduled_at, i.mode, p.code, p.full_name, p.contact_phone from interviews i join profiles p on p.id = i.profile_id
     where i.status='booked' order by i.scheduled_at limit 200`);
  const recent = await q<{ id: number; completed_at: Date; outcome: string | null; status: string; code: string; avg: number | null }>(
    `select i.id, i.completed_at, i.outcome, i.status, p.code, (select round(avg(score)::numeric, 1) from interview_scores s where s.interview_id=i.id)::float avg
     from interviews i join profiles p on p.id = i.profile_id where i.status in ('completed','no_show') order by i.completed_at desc limit 30`);
  const pendingNoInterview = await q<{ code: string; full_name: string; contact_phone: string; created_at: Date }>(
    `select code, full_name, contact_phone, created_at from profiles p where status='pending' and user_id is not null
     and not exists (select 1 from interviews i where i.profile_id=p.id and i.status='booked') order by created_at limit 50`);
  const slots = await q<{ id: number; starts_at: Date; mode: string; capacity: number; taken: string }>(
    `select s.id, s.starts_at, s.mode, s.capacity, (select count(*) from interviews i where i.slot_id=s.id and i.status='booked') taken
     from interview_slots s where s.starts_at > now() order by s.starts_at limit 100`);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Interviews</h1>
      {sp.err && <p className="rounded bg-red-50 p-2 text-sm text-red-700">Error: {sp.err}</p>}
      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Upcoming ({upcoming.length})</h2>
        <table className="w-full text-sm"><tbody>
          {upcoming.map((i) => (
            <tr key={i.id} className="border-t"><td className="py-1.5">{fmt(i.scheduled_at)}</td><td>{i.mode}</td><td>{i.code}</td><td>{i.full_name}</td><td>{i.contact_phone}</td>
              <td className="text-right"><Link href={`/admin/interviews/${i.id}`} className="rounded bg-rose-700 px-2 py-1 text-white">Open form</Link></td></tr>
          ))}
          {upcoming.length === 0 && <tr><td className="text-stone-500">No interviews booked.</td></tr>}
        </tbody></table>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-semibold">Book for a member (phone booking)</h2>
          <form action={adminBookInterviewAction} className="flex flex-wrap gap-2">
            <input name="code" placeholder="Profile ID" required className={inp} />
            <input name="at" type="datetime-local" required className={inp} />
            <select name="mode" className={inp}><option value="phone">Phone</option><option value="video">Video</option><option value="office">Office</option></select>
            <button className="rounded bg-stone-800 px-3 py-1.5 text-sm text-white">Book</button>
          </form>
          <h3 className="mb-1 mt-4 text-sm font-semibold">Pending members without a booking</h3>
          <ul className="max-h-64 overflow-auto text-sm">{pendingNoInterview.map((p) => <li key={p.code} className="border-t py-1">{p.code} · {p.full_name} · {p.contact_phone}</li>)}</ul>
        </section>
        <section className="rounded-lg bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-semibold">Open interview slots</h2>
          <form action={adminCreateSlotsAction} className="flex flex-wrap items-center gap-2 text-sm">
            <input name="date" type="date" required className={inp} />
            <input name="from" type="time" defaultValue="10:00" className={inp} /> to <input name="to" type="time" defaultValue="17:00" className={inp} />
            every <input name="every" type="number" defaultValue={30} className={inp + " w-16"} /> min
            <select name="mode" className={inp}><option value="phone">Phone</option><option value="video">Video</option><option value="office">Office</option></select>
            <input name="capacity" type="number" defaultValue={1} min={1} className={inp + " w-14"} title="Capacity" />
            <button className="rounded bg-stone-800 px-3 py-1.5 text-white">Create slots</button>
          </form>
          <ul className="mt-3 max-h-64 overflow-auto text-sm">
            {slots.map((s) => (
              <li key={s.id} className="flex items-center justify-between border-t py-1">
                <span>{fmt(s.starts_at)} · {s.mode} · {s.taken}/{s.capacity}</span>
                {Number(s.taken) === 0 && <form action={adminDeleteSlotAction}><input type="hidden" name="id" value={s.id} /><button className="text-xs text-red-700 underline">delete</button></form>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Recently completed</h2>
        <table className="w-full text-sm"><tbody>
          {recent.map((i) => <tr key={i.id} className="border-t"><td className="py-1">{i.completed_at && fmt(i.completed_at)}</td><td>{i.code}</td><td>{i.status === "no_show" ? "no show" : i.outcome}</td><td>{i.avg ?? "-"}</td><td><Link href={`/admin/interviews/${i.id}`} className="underline">view</Link></td></tr>)}
        </tbody></table>
      </section>
    </div>
  );
}
