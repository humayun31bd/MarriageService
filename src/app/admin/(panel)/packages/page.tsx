import { q } from "@/lib/db";
import { adminSavePackageAction, adminDeletePackageAction } from "@/app/actions";

type Pk = { id: number; name: string; description: string; price_bdt: string; duration_days: number; region: string; sort: number; active: boolean };
const inp = "rounded-md border border-stone-300 px-2 py-1.5 text-sm";

function Row({ p }: { p?: Pk }) {
  return (
    <form action={adminSavePackageAction} className="grid items-center gap-2 border-t border-stone-100 p-3 md:grid-cols-[1.2fr_2fr_100px_90px_100px_60px_auto_auto]">
      {p && <input type="hidden" name="id" value={p.id} />}
      <input name="name" defaultValue={p?.name} placeholder="Name" required className={inp} />
      <input name="description" defaultValue={p?.description} placeholder="Description" className={inp} />
      <input name="price_bdt" type="number" defaultValue={p ? Number(p.price_bdt) : ""} placeholder="Price ৳" className={inp} />
      <input name="duration_days" type="number" defaultValue={p?.duration_days} placeholder="Days" className={inp} />
      <select name="region" defaultValue={p?.region ?? "bd"} className={inp}><option value="bd">Bangladesh</option><option value="abroad">Abroad</option></select>
      <input name="sort" type="number" defaultValue={p?.sort ?? 0} className={inp} title="Sort order" />
      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Active</label>
      <button className="rounded-md bg-stone-800 px-3 py-1.5 text-sm text-white">{p ? "Save" : "Add"}</button>
    </form>
  );
}

export default async function Packages() {
  const rows = await q<Pk>("select * from packages order by sort, id");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Membership packages</h1>
      <div className="rounded-xl bg-white ring-1 ring-stone-200">
        {rows.map((p) => (
          <div key={p.id} className="flex items-center">
            <div className="flex-1"><Row p={p} /></div>
            <form action={adminDeletePackageAction} className="pr-3"><input type="hidden" name="id" value={p.id} /><button className="text-xs text-red-600 underline">Delete</button></form>
          </div>
        ))}
        <div className="bg-stone-50"><p className="px-3 pt-3 text-sm font-semibold">Add new package</p><Row /></div>
      </div>
    </div>
  );
}
