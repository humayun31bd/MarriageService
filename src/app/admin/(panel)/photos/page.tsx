import Link from "next/link";
import { q } from "@/lib/db";
import { adminPhotoReviewAction } from "@/app/admin-actions";

export default async function PhotoQueue() {
  const rows = await q<{ id: number; code: string; profile_id: number; gender: string; created_at: Date; count: string }>(
    `select ph.id, p.code, p.id profile_id, p.gender, ph.created_at,
            (select count(*) from profile_photos x where x.profile_id=p.id and x.status='approved') count
     from profile_photos ph join profiles p on p.id = ph.profile_id where ph.status='pending' order by ph.created_at limit 120`);
  const btn = (id: number, decision: string, label: string, cls: string) => (
    <form action={adminPhotoReviewAction}><input type="hidden" name="id" value={id} /><input type="hidden" name="decision" value={decision} />
      <button className={`rounded px-2 py-1 text-xs font-semibold ${cls}`}>{label}</button></form>
  );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Photo approval ({rows.length})</h1>
      <p className="text-sm text-stone-600">Approve clear photos of the member only. Reject group photos, heavy filters, text, celebrities or anything inappropriate. Approved photos are watermarked for other members.</p>
      {rows.length === 0 && <p className="rounded bg-white p-4 text-sm shadow-sm">Queue is empty.</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
        {rows.map((r) => (
          <div key={r.id} className="overflow-hidden rounded-lg bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <a href={`/api/photo/${r.id}`} target="_blank"><img src={`/api/photo/${r.id}`} alt="" className="aspect-square w-full object-cover" /></a>
            <div className="space-y-1 p-2 text-xs">
              <Link href={`/admin/profiles/${r.profile_id}`} className="font-semibold underline">{r.code}</Link> · {r.gender} · {r.count} approved
              <div className="flex gap-1">{btn(r.id, "approve", "Approve", "bg-emerald-600 text-white")}{btn(r.id, "reject", "Reject", "bg-red-600 text-white")}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
