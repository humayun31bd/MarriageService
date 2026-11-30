import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember, isStaff } from "@/lib/auth";
import { one } from "@/lib/db";
import { ProfileForm } from "@/components/Forms";
import { memberUpdateAction } from "@/app/actions";
import { MemberNav } from "@/components/MemberNav";
import { touchActive } from "@/lib/chat";

const STATUS_TEXT: Record<string, [string, string]> = {
  pending: ["bg-amber-100 text-amber-900", "Pending interview. Book a short interview on the Interview tab. Your profile is not visible to members until it is verified."],
  verified: ["bg-emerald-100 text-emerald-900", "Verified. Your profile is live and visible to other members."],
  paused: ["bg-stone-200 text-stone-800", "Paused. Your profile is hidden. Contact our office to resume."],
  matched: ["bg-sky-100 text-sky-900", "Matched. Congratulations!"],
  closed: ["bg-stone-200 text-stone-800", "Closed."],
  draft: ["bg-stone-200 text-stone-800", "Draft."],
};

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string; needverify?: string }> }) {
  const s = await requireMember();
  if (isStaff(s)) redirect("/admin");
  const sp = await searchParams;
  const p = await one("select * from profiles where user_id=$1", [s.uid]);
  if (!p) return <main className="mx-auto max-w-3xl p-10">No profile found. Please contact our office.</main>;
  const [cls, text] = STATUS_TEXT[p.status as string] ?? STATUS_TEXT.draft;
  await touchActive(p.id);
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p as { id: number }} active="/dashboard" />
      {sp.welcome && <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">Welcome! Your profile was created. Next: add 3 to 6 photos and book your interview.</p>}
      {sp.needverify && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Your profile must be interview verified before you can send interest. <Link href="/dashboard/interview" className="underline">Book an interview</Link>.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-rose-800">My Profile</h1>
          <p className="text-sm text-stone-600">Profile ID: <b>{p.code}</b> · <Link href={`/profile/${p.code}`} className="text-rose-700 underline">View public page</Link></p>
        </div>
        <Link href="/search" className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white">Search partners</Link>
      </div>
      <p className={`rounded-md p-3 text-sm ${cls}`}><b className="capitalize">{p.status}:</b> {text.split(". ").slice(1).join(". ") || text}</p>
      {p.reject_reason && p.status === "paused" && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200"><b>Note from our office:</b> {p.reject_reason as string}</p>}
      <ProfileForm action={memberUpdateAction} profile={p} mode="member" submitLabel="Save changes" />
    </main>
  );
}
