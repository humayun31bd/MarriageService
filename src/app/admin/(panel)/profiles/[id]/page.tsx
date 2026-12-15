import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { ProfileForm } from "@/components/Forms";
import { adminSaveProfileAction, adminDeleteProfileAction } from "@/app/actions";
import { Avatar } from "@/components/ProfileCard";
import { adminSetPlanAction, adminPhotoReviewAction } from "@/app/admin-actions";

export default async function EditProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const p = isNew ? null : await one("select p.*, u.email as account_email from profiles p left join users u on u.id = p.user_id where p.id=$1", [parseInt(id) || 0]);
  if (!isNew && !p) notFound();
  const inquiries = p ? await q<{ id: number; name: string; phone: string; created_at: Date; handled: boolean }>("select id, name, phone, created_at, handled from inquiries where profile_id=$1 order by created_at desc limit 20", [p.id]) : [];
  const releases = p ? await q<{ id: number; to_name: string; to_phone: string; fee_bdt: string; created_at: Date }>("select id, to_name, to_phone, fee_bdt, created_at from contact_releases where profile_id=$1 order by created_at desc", [p.id]) : [];
  const photos = p ? await q<{ id: number; status: string; is_main: boolean }>("select id, status, is_main from profile_photos where profile_id=$1 order by is_main desc, id", [p.id]) : [];
  const ivs = p ? await q<{ id: number; scheduled_at: Date; status: string; outcome: string | null }>("select id, scheduled_at, status, outcome from interviews where profile_id=$1 order by id desc", [p.id]) : [];
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link href="/admin/profiles" className="text-sm text-rose-700 hover:underline">← All profiles</Link>
      <div className="flex flex-wrap items-center gap-4">
        {p && <Avatar p={p as never} showPhoto className="h-20 w-20 rounded-full" />}
        <div>
          <h1 className="text-2xl font-bold">{isNew ? "Add profile" : `Edit ${p!.full_name}`}</h1>
          {p && <p className="text-sm text-stone-500">ID {p.code} · {p.views} views · {p.account_email ? `member account: ${p.account_email}` : "added by staff"}{p.is_demo ? " · demo" : ""}</p>}
        </div>
      </div>
      <ProfileForm action={adminSaveProfileAction} profile={p ?? null} mode="admin" submitLabel={isNew ? "Create profile" : "Save profile"} />
      {p && (
        <>
          <section className="grid gap-4 rounded-xl bg-white p-4 ring-1 ring-stone-200 md:grid-cols-2">
            <div>
              <h2 className="mb-2 font-semibold">Plan</h2>
              <form action={adminSetPlanAction} className="flex flex-wrap items-center gap-2 text-sm">
                <input type="hidden" name="profile_id" value={String(p.id)} />
                <select name="plan" defaultValue={String(p.plan)} className="rounded border px-2 py-1"><option value="free">Free</option><option value="silver">Silver</option><option value="gold">Gold</option></select>
                until <input type="date" name="until" defaultValue={p.plan_expires_at ? new Date(p.plan_expires_at as Date).toISOString().slice(0, 10) : ""} className="rounded border px-2 py-1" />
                <button className="rounded bg-stone-800 px-3 py-1 text-white">Set plan</button>
              </form>
              <p className="mt-1 text-xs text-stone-500">Paid plans are normally set automatically from <Link href="/admin/payments" className="underline">Payments</Link>.</p>
              <h2 className="mb-1 mt-4 font-semibold">Interviews</h2>
              {ivs.length === 0 ? <p className="text-sm text-stone-500">None.</p> : <ul className="text-sm">{ivs.map((i) => <li key={i.id}><Link href={`/admin/interviews/${i.id}`} className="underline">{new Date(i.scheduled_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</Link> · {i.status}{i.outcome && ` · ${i.outcome}`}</li>)}</ul>}
            </div>
            <div>
              <h2 className="mb-2 font-semibold">Photos ({photos.length})</h2>
              <div className="grid grid-cols-3 gap-2">
                {photos.map((ph) => (
                  <div key={ph.id} className="text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/photo/${ph.id}`} alt="" className="aspect-square w-full rounded object-cover" />
                    <span>{ph.status}{ph.is_main && " · main"}</span>
                    <form action={adminPhotoReviewAction} className="flex gap-1"><input type="hidden" name="id" value={ph.id} />
                      {ph.status !== "approved" && <button name="decision" value="approve" className="underline">approve</button>}
                      {ph.status !== "rejected" && <button name="decision" value="reject" className="underline">reject</button>}
                      {!ph.is_main && ph.status === "approved" && <button name="decision" value="main" className="underline">main</button>}</form>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="rounded-xl bg-white p-4 ring-1 ring-stone-200">
            <h2 className="mb-2 font-semibold">Contact requests for this profile</h2>
            {inquiries.length === 0 ? <p className="text-sm text-stone-500">None yet.</p> : (
              <ul className="text-sm">{inquiries.map((i) => <li key={i.id} className="border-t border-stone-100 py-1">{i.name} · {i.phone} · {new Date(i.created_at).toLocaleString()} {i.handled ? "✓" : ""}</li>)}</ul>
            )}
          </section>
          <section className="rounded-xl bg-white p-4 ring-1 ring-stone-200">
            <h2 className="mb-2 font-semibold">Contact released to</h2>
            {releases.length === 0 ? <p className="text-sm text-stone-500">Not released to anyone yet.</p> : (
              <ul className="text-sm">{releases.map((r) => <li key={r.id} className="border-t border-stone-100 py-1">{r.to_name} · {r.to_phone} · ৳{Number(r.fee_bdt).toLocaleString()} · {new Date(r.created_at).toLocaleDateString()}</li>)}</ul>
            )}
          </section>
          <form action={adminDeleteProfileAction} className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
            <input type="hidden" name="id" value={String(p.id)} />
            <p className="mb-2 text-sm text-red-800">Permanently delete this profile and its photo. This cannot be undone.</p>
            <button className="rounded-md bg-red-700 px-3 py-1.5 text-sm text-white">Delete profile</button>
          </form>
        </>
      )}
    </div>
  );
}
