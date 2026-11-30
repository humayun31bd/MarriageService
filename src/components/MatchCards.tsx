import Link from "next/link";
import { reactAction } from "@/app/member-actions";
import { Avatar } from "@/components/ProfileCard";
import { VerifiedBadge } from "@/components/MemberNav";
import { heightLabel } from "@/lib/profiles";

export type MiniProfile = { id: number; code: string; gender: string; photo_key: string | null; age: number; height_cm: number | null; religion: string; district: string | null; country: string; profession: string | null; education: string | null; marital_status: string; verified: boolean };

/** SQL select list producing MiniProfile columns from alias c. */
export const MINI_COLS = `c.id, c.code, c.gender, c.photo_key, date_part('year', age(c.dob))::int age, c.height_cm, c.religion, c.district, c.country, c.profession, c.education, c.marital_status,
  exists (select 1 from interviews iv where iv.profile_id = c.id and iv.outcome = 'approved') verified`;

export function ReactButtons({ id, done }: { id: number; done?: string | null }) {
  if (done === "interested") return <p className="text-sm font-semibold text-emerald-700">♥ Interest sent</p>;
  if (done === "skipped") return <p className="text-sm text-stone-500">Skipped</p>;
  const b = (action: string, label: string, cls: string) => (
    <form action={reactAction}><input type="hidden" name="candidate_id" value={id} /><input type="hidden" name="action" value={action} />
      <button className={`rounded-md px-3 py-1.5 text-sm font-semibold ${cls}`}>{label}</button></form>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {b("interested", "♥ Interested", "bg-rose-700 text-white hover:bg-rose-800")}
      {done !== "shortlisted" && b("shortlist", "☆ Shortlist", "bg-amber-100 text-amber-900 hover:bg-amber-200")}
      {b("skip", "Skip", "bg-stone-100 text-stone-700 hover:bg-stone-200")}
    </div>
  );
}

export function MiniCard({ c, children, note }: { c: MiniProfile; children?: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="flex gap-4 rounded-xl bg-white p-3 ring-1 ring-rose-100">
      <Link href={`/profile/${c.code}`} className="shrink-0"><Avatar p={c} showPhoto className="h-28 w-28 rounded-lg" /></Link>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/profile/${c.code}`} className="font-bold text-rose-800 hover:underline">{c.code}</Link>
          {c.verified && <VerifiedBadge small />}
        </div>
        <p className="text-sm text-stone-700">{c.age} yrs · {heightLabel(c.height_cm)} · {c.religion} · {c.marital_status}</p>
        <p className="text-sm text-stone-600">{[c.education, c.profession, c.district ?? c.country].filter(Boolean).join(" · ")}</p>
        {note}
        {children}
      </div>
    </div>
  );
}
