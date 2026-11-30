import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { ProfileForm } from "@/components/Forms";
import { adminSaveProfileAction, adminDeleteProfileAction } from "@/app/actions";
import { Avatar } from "@/components/ProfileCard";

export default async function EditProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const p = isNew ? null : await one("select p.*, u.email as account_email from profiles p left join users u on u.id = p.user_id where p.id=$1", [parseInt(id) || 0]);
  if (!isNew && !p) notFound();
  const inquiries = p ? await q<{ id: number; name: string; phone: string; created_at: Date; handled: boolean }>("select id, name, phone, created_at, handled from inquiries where profile_id=$1 order by created_at desc limit 20", [p.id]) : [];
  const releases = p ? await q<{ id: number; to_name: string; to_phone: string; fee_bdt: string; created_at: Date }>("select id, to_name, to_phone, fee_bdt, created_at from contact_releases where profile_id=$1 order by created_at desc", [p.id]) : [];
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
