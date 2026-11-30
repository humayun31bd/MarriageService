import Link from "next/link";
import { q, one } from "@/lib/db";
import { loadMember, MemberNav } from "@/components/MemberNav";
import { MiniCard, ReactButtons, MINI_COLS, type MiniProfile } from "@/components/MatchCards";
import { buildBatchFor, dhakaNow } from "@/lib/matching";

export const metadata = { title: "Daily suggestions | ARGG Marriage Media", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SuggestionsPage() {
  const p = await loadMember();
  if (p.status !== "verified") {
    return (
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
        <MemberNav p={p} active="/dashboard/suggestions" />
        <p className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900 ring-1 ring-amber-200">Daily suggestions start after your interview. <Link href="/dashboard/interview" className="font-semibold underline">Book your interview</Link>, add your <Link href="/dashboard/photos" className="underline">photos</Link> and set your <Link href="/dashboard/preferences" className="underline">preferences</Link>.</p>
      </main>
    );
  }
  // Lazily release today's batch (the hourly scheduler normally does this already).
  const note = (await buildBatchFor(p.id)).note;
  const rules = await one<{ release_hour: number; quota: number }>("select release_hour, quota from suggestion_rules where media_center_id=(select media_center_id from profiles where id=$1) and plan=$2", [p.id, p.plan]);
  const { d: today } = await dhakaNow();
  const rows = await q<MiniProfile & { reason: string; state: string; batch_date: string }>(
    `select ${MINI_COLS}, s.reason, s.state, to_char(s.batch_date, 'YYYY-MM-DD') batch_date
     from suggestions s join profiles c on c.id = s.candidate_id
     where s.profile_id=$1 and s.batch_date > current_date - 14 and c.status='verified'
       and not exists (select 1 from blocks b where (b.blocker_profile=$1 and b.blocked_profile=c.id) or (b.blocker_profile=c.id and b.blocked_profile=$1))
     order by s.batch_date desc, s.position`, [p.id]);
  const todays = rows.filter((r) => r.batch_date === today);
  const earlier = rows.filter((r) => r.batch_date !== today && r.state === "new");
  const hasPrefs = !!(await one("select 1 from preferences where profile_id=$1", [p.id]));
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/suggestions" />
      <div>
        <h1 className="text-2xl font-bold text-rose-800">Today&apos;s suggestions</h1>
        <p className="text-sm text-stone-600">Your plan includes {rules?.quota} hand-picked profiles each day, released at {rules?.release_hour}:00. Mark each one Interested, Shortlist or Skip.</p>
      </div>
      {!hasPrefs && <p className="rounded-md bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">Tip: <Link href="/dashboard/preferences" className="font-semibold underline">set your partner preferences</Link> to get better suggestions.</p>}
      {note.startsWith("paused") && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">New suggestions are paused until you respond to the ones below.</p>}
      {todays.length === 0 && !note.startsWith("paused") && <p className="rounded-xl bg-white p-5 text-sm text-stone-600 ring-1 ring-rose-100">{note === "before release time" ? `Today's suggestions arrive at ${rules?.release_hour}:00.` : "No new suggestions today. We will look again tomorrow."}</p>}
      <div className="space-y-3">
        {todays.map((c) => (
          <MiniCard key={c.id} c={c} note={<p className="text-xs text-rose-700">{c.reason}</p>}><ReactButtons id={c.id} done={c.state} /></MiniCard>
        ))}
      </div>
      {earlier.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-rose-800">Waiting for your answer</h2>
          {earlier.map((c) => <MiniCard key={c.id} c={c} note={<p className="text-xs text-rose-700">{c.reason}</p>}><ReactButtons id={c.id} done={c.state} /></MiniCard>)}
        </section>
      )}
    </main>
  );
}
