import { q, one } from "@/lib/db";
import { loadMember, MemberNav, VerifiedBadge } from "@/components/MemberNav";
import { bookInterviewAction, cancelInterviewAction } from "@/app/member-actions";

export const metadata = { title: "My interview | ARGG Marriage Media", robots: { index: false } };

const fmt = (d: Date) => new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const MODE: Record<string, string> = { phone: "Phone call", video: "Video call", office: "At our office" };

export default async function InterviewPage({ searchParams }: { searchParams: Promise<{ booked?: string; err?: string }> }) {
  const p = await loadMember();
  const sp = await searchParams;
  const booked = await one<{ id: number; scheduled_at: Date; mode: string }>("select id, scheduled_at, mode from interviews where profile_id=$1 and status='booked' order by scheduled_at limit 1", [p.id]);
  const last = await one<{ outcome: string | null; status: string; completed_at: Date | null }>("select outcome, status, completed_at from interviews where profile_id=$1 and status in ('completed','no_show') order by id desc limit 1", [p.id]);
  const slots = booked || p.status === "verified" ? [] : await q<{ id: number; starts_at: Date; mode: string }>(
    `select s.id, s.starts_at, s.mode from interview_slots s
     where s.starts_at > now() + interval '1 hour' and s.starts_at < now() + interval '21 days'
       and (select count(*) from interviews i where i.slot_id = s.id and i.status='booked') < s.capacity
     order by s.starts_at limit 60`);
  const byDay = new Map<string, typeof slots>();
  for (const s of slots) {
    const d = new Date(s.starts_at).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", weekday: "long", day: "numeric", month: "long" });
    byDay.set(d, [...(byDay.get(d) ?? []), s]);
  }
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/interview" />
      <div>
        <h1 className="text-2xl font-bold text-rose-800">Verification interview</h1>
        <p className="text-sm text-stone-600">Every member has a short interview (about 20 minutes) with our staff. We check your identity and talk about your family and expectations. This keeps the platform safe for everyone.</p>
      </div>
      {sp.booked && <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Your interview is booked. Please keep your NID or passport ready.</p>}
      {sp.err === "full" && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">That time was just taken. Please choose another.</p>}
      {sp.err === "already" && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">You already have an interview booked.</p>}

      {p.status === "verified" ? (
        <div className="rounded-xl bg-emerald-50 p-5 ring-1 ring-emerald-200"><VerifiedBadge /><p className="mt-2 text-sm text-emerald-900">Your profile is verified. You receive new suggestions every day.</p></div>
      ) : booked ? (
        <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
          <p className="text-sm text-stone-600">Your interview</p>
          <p className="text-lg font-semibold text-rose-800">{fmt(booked.scheduled_at)} · {MODE[booked.mode]}</p>
          <p className="mt-1 text-sm text-stone-600">{booked.mode === "office" ? "Please come to our office 10 minutes early." : "Our staff will call your registered mobile number."} Bring your NID/passport.</p>
          <form action={cancelInterviewAction} className="mt-3"><input type="hidden" name="id" value={booked.id} /><button className="text-sm text-stone-600 underline">Cancel and choose another time</button></form>
        </div>
      ) : (
        <div className="space-y-4">
          {last?.status === "no_show" && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">We missed you at your last interview. Please book a new time.</p>}
          {last?.outcome === "followup" && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Our staff need a short follow-up conversation. Please book a new time.</p>}
          {byDay.size === 0 && <p className="rounded-xl bg-white p-5 text-sm text-stone-600 ring-1 ring-rose-100">No free times right now. Our office will call you to schedule, or call us during office hours.</p>}
          {[...byDay].map(([day, list]) => (
            <div key={day} className="rounded-xl bg-white p-4 ring-1 ring-rose-100">
              <h2 className="mb-2 font-semibold text-rose-800">{day}</h2>
              <div className="flex flex-wrap gap-2">
                {list.map((s) => (
                  <form key={s.id} action={bookInterviewAction}>
                    <input type="hidden" name="slot_id" value={s.id} />
                    <button className="rounded-md border border-rose-200 px-3 py-1.5 text-sm hover:bg-rose-50">
                      {new Date(s.starts_at).toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit" })} · {MODE[s.mode]}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
