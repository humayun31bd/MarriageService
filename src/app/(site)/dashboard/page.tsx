import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember, isStaff } from "@/lib/auth";
import { one } from "@/lib/db";
import { ProfileForm } from "@/components/Forms";
import { memberUpdateAction } from "@/app/actions";

const STATUS_TEXT: Record<string, [string, string]> = {
  pending: ["bg-amber-100 text-amber-900", "Pending interview. Our staff will call you to schedule a short interview. Your profile is not public yet."],
  verified: ["bg-emerald-100 text-emerald-900", "Verified. Your profile is live and visible to other members."],
  paused: ["bg-stone-200 text-stone-800", "Paused. Your profile is hidden. Contact our office to resume."],
  matched: ["bg-sky-100 text-sky-900", "Matched. Congratulations!"],
  closed: ["bg-stone-200 text-stone-800", "Closed."],
  draft: ["bg-stone-200 text-stone-800", "Draft."],
};

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const s = await requireMember();
  if (isStaff(s)) redirect("/admin");
  const sp = await searchParams;
  const p = await one("select * from profiles where user_id=$1", [s.uid]);
  if (!p) return <main className="mx-auto max-w-3xl p-10">No profile found. Please contact our office.</main>;
  const [cls, text] = STATUS_TEXT[p.status as string] ?? STATUS_TEXT.draft;
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      {sp.welcome && <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Welcome! Your profile was created. Add a photo below to complete it.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-rose-800">My Profile</h1>
          <p className="text-sm text-stone-600">Profile ID: <b>{p.code}</b> · <Link href={`/profile/${p.code}`} className="text-rose-700 underline">View public page</Link></p>
        </div>
        <Link href="/search" className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white">Search partners</Link>
      </div>
      <p className={`rounded-md p-3 text-sm ${cls}`}><b className="capitalize">{p.status}:</b> {text.split(". ").slice(1).join(". ") || text}</p>
      <ProfileForm action={memberUpdateAction} profile={p} mode="member" submitLabel="Save changes" />
    </main>
  );
}
