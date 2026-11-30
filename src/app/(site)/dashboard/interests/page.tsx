import Link from "next/link";
import { q } from "@/lib/db";
import { loadMember, MemberNav } from "@/components/MemberNav";
import { MiniCard, ReactButtons, MINI_COLS, type MiniProfile } from "@/components/MatchCards";
import { respondInterestAction } from "@/app/member-actions";

export const metadata = { title: "Interests | ARGG Marriage Media", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = [["received", "Received"], ["sent", "Sent"], ["mutual", "Mutual"], ["shortlist", "Shortlist"]] as const;
const notBlocked = `not exists (select 1 from blocks b where (b.blocker_profile=$1 and b.blocked_profile=c.id) or (b.blocker_profile=c.id and b.blocked_profile=$1))`;

export default async function InterestsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const p = await loadMember();
  const tab = (await searchParams).tab ?? "received";
  type Row = MiniProfile & { iid: number; status: string; conv: number | null };
  const convCol = `(select id from conversations cv where cv.profile_a = least($1, c.id) and cv.profile_b = greatest($1, c.id)) conv`;
  let rows: Row[] = [];
  if (tab === "received")
    rows = await q<Row>(`select ${MINI_COLS}, i.id iid, i.status, ${convCol} from interests i join profiles c on c.id = i.from_profile
                         where i.to_profile=$1 and i.action='interested' and i.status <> 'declined' and ${notBlocked} order by i.status='pending' desc, i.created_at desc`, [p.id]);
  else if (tab === "sent")
    rows = await q<Row>(`select ${MINI_COLS}, i.id iid, i.status, ${convCol} from interests i join profiles c on c.id = i.to_profile
                         where i.from_profile=$1 and i.action='interested' and ${notBlocked} order by i.created_at desc`, [p.id]);
  else if (tab === "mutual")
    rows = await q<Row>(`select ${MINI_COLS}, i.id iid, i.status, ${convCol} from interests i join profiles c on c.id = case when i.from_profile=$1 then i.to_profile else i.from_profile end
                         where (i.from_profile=$1 or i.to_profile=$1) and i.action='interested' and i.status='accepted' and ${notBlocked} order by i.responded_at desc`, [p.id]);
  else
    rows = await q<Row>(`select ${MINI_COLS}, i.id iid, i.status, null::int conv from interests i join profiles c on c.id = i.to_profile
                         where i.from_profile=$1 and i.action='shortlist' and c.status='verified' and ${notBlocked}
                           and not exists (select 1 from interests j where j.from_profile=$1 and j.to_profile=c.id and j.action in ('interested','skip'))
                         order by i.created_at desc`, [p.id]);
  // de-duplicate mutual rows (both directions accepted)
  const seen = new Set<number>();
  rows = rows.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/interests" />
      <h1 className="text-2xl font-bold text-rose-800">Interests</h1>
      <div className="flex gap-2 border-b border-rose-100">
        {TABS.map(([k, l]) => <Link key={k} href={`?tab=${k}`} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? "border-rose-700 font-semibold text-rose-800" : "border-transparent text-stone-600"}`}>{l}</Link>)}
      </div>
      {rows.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-stone-600 ring-1 ring-rose-100">Nothing here yet.</p>}
      <div className="space-y-3">
        {rows.map((c) => (
          <MiniCard key={c.id} c={c}>
            {tab === "received" && c.status === "pending" && (
              <div className="flex gap-2">
                <form action={respondInterestAction}><input type="hidden" name="id" value={c.iid} /><input type="hidden" name="decision" value="accept" /><button className="rounded-md bg-rose-700 px-3 py-1.5 text-sm font-semibold text-white">Accept and chat</button></form>
                <form action={respondInterestAction}><input type="hidden" name="id" value={c.iid} /><input type="hidden" name="decision" value="decline" /><button className="rounded-md bg-stone-100 px-3 py-1.5 text-sm text-stone-700">Decline politely</button></form>
              </div>
            )}
            {tab === "sent" && c.status === "pending" && <p className="text-sm text-stone-500">Waiting for reply</p>}
            {tab === "sent" && c.status === "declined" && <p className="text-sm text-stone-500">Not a match this time</p>}
            {c.status === "accepted" && c.conv && <Link href={`/dashboard/messages/${c.conv}`} className="inline-block rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white">Open chat</Link>}
            {tab === "shortlist" && <ReactButtons id={c.id} done="shortlisted" />}
          </MiniCard>
        ))}
      </div>
    </main>
  );
}
