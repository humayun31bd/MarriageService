import { q } from "@/lib/db";
import { loadMember, MemberNav } from "@/components/MemberNav";
import { SimpleForm } from "@/components/Forms";
import { uploadPhotosAction, photoSetMainAction, photoDeleteAction, photoVisibilityAction } from "@/app/member-actions";
import { MAX_PHOTOS, MIN_PHOTOS } from "@/lib/photos";

export const metadata = { title: "My photos | ARGG Marriage Media", robots: { index: false } };

const VIS: [string, string][] = [
  ["members", "All verified members (watermarked)"],
  ["mutual", "Only members with mutual interest"],
  ["staff", "Only our office staff"],
];

export default async function PhotosPage() {
  const p = await loadMember();
  const photos = await q<{ id: number; status: string; is_main: boolean }>("select id, status, is_main from profile_photos where profile_id=$1 and status <> 'rejected' order by is_main desc, id", [p.id]);
  const rejected = await q<{ id: number }>("select id from profile_photos where profile_id=$1 and status='rejected' and created_at > now() - interval '30 days'", [p.id]);
  const left = MAX_PHOTOS - photos.length;
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/photos" />
      <div>
        <h1 className="text-2xl font-bold text-rose-800">My photos</h1>
        <p className="text-sm text-stone-600">Add {MIN_PHOTOS} to {MAX_PHOTOS} clear, recent photos. Our staff approve each photo before others can see it. Other members only see watermarked copies.</p>
      </div>
      {photos.length < MIN_PHOTOS && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">You have {photos.length} photo(s). Please add at least {MIN_PHOTOS}.</p>}
      {rejected.length > 0 && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">{rejected.length} photo(s) were not approved recently. Please use clear photos of yourself only, without filters, group shots or text.</p>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {photos.map((ph) => (
          <div key={ph.id} className="overflow-hidden rounded-xl bg-white ring-1 ring-rose-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/photo/${ph.id}`} alt="" className="aspect-square w-full object-cover" />
            <div className="flex flex-wrap items-center gap-2 p-2 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-semibold ${ph.status === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>{ph.status === "approved" ? "Approved" : "Waiting for approval"}</span>
              {ph.is_main ? <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-800">Main</span> : (
                <form action={photoSetMainAction}><input type="hidden" name="id" value={ph.id} /><button className="text-rose-700 underline">Make main</button></form>
              )}
              <form action={photoDeleteAction} className="ml-auto"><input type="hidden" name="id" value={ph.id} /><button className="text-stone-500 underline">Remove</button></form>
            </div>
          </div>
        ))}
      </div>

      {left > 0 && (
        <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
          <h2 className="mb-3 font-semibold text-rose-800">Add photos ({left} more allowed)</h2>
          <SimpleForm action={uploadPhotosAction} submit="Upload">
            <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple required className="block w-full text-sm" />
            <p className="text-xs text-stone-500">JPEG, PNG or WebP, up to 5 MB each. Location data is removed automatically.</p>
          </SimpleForm>
        </div>
      )}

      <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
        <h2 className="mb-3 font-semibold text-rose-800">Who can see my photos</h2>
        <form action={photoVisibilityAction} className="space-y-2 text-sm">
          {VIS.map(([v, l]) => (
            <label key={v} className="flex items-center gap-2"><input type="radio" name="visibility" value={v} defaultChecked={p.photo_visibility === v} /> {l}</label>
          ))}
          <button className="mt-2 rounded-md bg-rose-700 px-4 py-2 font-semibold text-white">Save</button>
        </form>
      </div>
    </main>
  );
}
