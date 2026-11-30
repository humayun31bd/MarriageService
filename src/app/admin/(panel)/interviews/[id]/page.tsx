import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { adminCompleteInterviewAction } from "@/app/admin-actions";

const AREAS: [string, string, string][] = [
  ["identity", "Identity & documents", "NID/passport matches name, age, photo"],
  ["family", "Family background", "Family details consistent and confirmed"],
  ["expectations", "Marriage expectations", "Realistic, clear about timeline and partner"],
  ["communication", "Communication & conduct", "Respectful, honest, cooperative"],
  ["risk", "Safety / risk (5 = no concern)", "No signs of fraud, coercion, existing marriage"],
];
const ERR: Record<string, string> = { scores: "Score all five areas (1 to 5).", id: "Approval requires the ID check.", reason: "Rejection needs a reason the member will see.", outcome: "Choose an outcome." };

export default async function InterviewForm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ err?: string; saved?: string }> }) {
  const id = parseInt((await params).id) || 0;
  const sp = await searchParams;
  const iv = await one<{ id: number; profile_id: number; status: string; outcome: string | null; notes: string | null; reject_reason: string | null; id_checked: boolean; scheduled_at: Date; mode: string; interviewer: string | null }>(
    "select i.*, u.name interviewer from interviews i left join users u on u.id = i.interviewer_id where i.id=$1", [id]);
  if (!iv) notFound();
  const p = (await one("select * from profiles where id=$1", [iv.profile_id]))!;
  const scores = Object.fromEntries((await q<{ area: string; score: number }>("select area, score from interview_scores where interview_id=$1", [id])).map((r) => [r.area, r.score]));
  const photos = await q<{ id: number; status: string }>("select id, status from profile_photos where profile_id=$1 order by is_main desc, id", [p.id]);
  const done = iv.status !== "booked";
  return (
    <div className="space-y-4">
      <Link href="/admin/interviews" className="text-sm underline">← Interviews</Link>
      <h1 className="text-2xl font-bold">Interview #{iv.id} · {p.code as string}</h1>
      {sp.saved && <p className="rounded bg-emerald-50 p-2 text-sm text-emerald-800">Saved.</p>}
      {sp.err && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{ERR[sp.err] ?? sp.err}</p>}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <section className="space-y-2 rounded-lg bg-white p-4 text-sm shadow-sm">
          <p><b>{p.full_name as string}</b> · {p.gender as string} · DOB {new Date(p.dob as Date).toISOString().slice(0, 10)}</p>
          <p>{p.religion as string} · {p.marital_status as string} · {p.district as string ?? p.country as string}</p>
          <p>{p.education as string} · {p.profession as string}</p>
          <p>Phone: {p.contact_phone as string} · Posted by {p.posted_by as string}</p>
          <p>Scheduled: {new Date(iv.scheduled_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} ({iv.mode})</p>
          <Link href={`/admin/profiles/${p.id}`} className="underline">Edit profile</Link> · <Link href="/admin/photos" className="underline">Photo queue</Link>
          <div className="grid grid-cols-3 gap-2 pt-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos.map((ph) => <div key={ph.id}><img src={`/api/photo/${ph.id}`} alt="" className="aspect-square w-full rounded object-cover" /><p className="text-xs text-stone-500">{ph.status}</p></div>)}
          </div>
        </section>
        <form action={adminCompleteInterviewAction} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
          <input type="hidden" name="id" value={iv.id} />
          {done && <p className="rounded bg-stone-100 p-2 text-sm">Completed by {iv.interviewer ?? "-"}: <b>{iv.status === "no_show" ? "no show" : iv.outcome}</b>. You can edit and save again.</p>}
          {AREAS.map(([k, label, hint]) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <div><p className="text-sm font-medium">{label}</p><p className="text-xs text-stone-500">{hint}</p></div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="cursor-pointer"><input type="radio" name={`score_${k}`} value={n} defaultChecked={scores[k] === n} className="peer sr-only" />
                    <span className="block rounded border px-2.5 py-1 text-sm peer-checked:border-rose-700 peer-checked:bg-rose-700 peer-checked:text-white">{n}</span></label>
                ))}
              </div>
            </div>
          ))}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="id_checked" defaultChecked={iv.id_checked} /> ID document checked and matches profile</label>
          <textarea name="notes" defaultValue={iv.notes ?? ""} placeholder="Private staff notes" className="h-24 w-full rounded border p-2 text-sm" />
          <div className="flex flex-wrap gap-3 text-sm">
            {[["approved", "Approve (verify profile)"], ["followup", "Needs follow-up"], ["rejected", "Reject"], ["no_show", "No show"]].map(([v, l]) => (
              <label key={v} className="flex items-center gap-1"><input type="radio" name="outcome" value={v} defaultChecked={(iv.status === "no_show" ? "no_show" : iv.outcome) === v} required /> {l}</label>
            ))}
          </div>
          <input name="reject_reason" defaultValue={iv.reject_reason ?? ""} placeholder="Reason shown to member if rejected" className="w-full rounded border p-2 text-sm" />
          <button className="rounded bg-rose-700 px-4 py-2 font-semibold text-white">Save interview</button>
        </form>
      </div>
    </div>
  );
}
