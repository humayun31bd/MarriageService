import Link from "next/link";
import { searchProfiles, heightLabel } from "@/lib/profiles";
import { Pagination } from "@/components/ProfileCard";
import { adminSetStatusAction } from "@/app/actions";
import { DISTRICTS, RELIGIONS, MARITAL, STATUSES } from "@/lib/options.mjs";

type SP = Record<string, string | string[] | undefined>;
const sel = "rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm";
const v = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

const BADGE: Record<string, string> = { verified: "bg-emerald-100 text-emerald-800", pending: "bg-amber-100 text-amber-800", paused: "bg-stone-200 text-stone-700", matched: "bg-sky-100 text-sky-800", closed: "bg-stone-200 text-stone-500", draft: "bg-stone-100 text-stone-600" };

export default async function AdminProfiles({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const res = await searchProfiles(sp, { publicOnly: false, pageSize: 30 });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Profiles <span className="text-base font-normal text-stone-500">({res.total.toLocaleString()})</span></h1>
        <Link href="/admin/profiles/new" className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white">+ Add profile</Link>
      </div>
      {sp.saved && <p className="rounded-md bg-emerald-50 p-2 text-sm text-emerald-800">Saved profile {sp.saved}.</p>}
      <form className="flex flex-wrap gap-2 rounded-xl bg-white p-3 ring-1 ring-stone-200">
        <input name="q" defaultValue={v(sp, "q")} placeholder="ID, name, phone, email" className={`${sel} w-56`} />
        <select name="status" defaultValue={v(sp, "status")} className={sel}><option value="">All status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select name="lf" defaultValue={v(sp, "lf")} className={sel}><option value="">Bride & groom</option><option value="bride">Brides</option><option value="groom">Grooms</option></select>
        <select name="religion" defaultValue={v(sp, "religion")} className={sel}><option value="">Religion</option>{RELIGIONS.map((s) => <option key={s}>{s}</option>)}</select>
        <select name="marital" defaultValue={v(sp, "marital")} className={sel}><option value="">Marital</option>{MARITAL.map((s) => <option key={s}>{s}</option>)}</select>
        <select name="district" defaultValue={v(sp, "district")} className={sel}><option value="">District</option>{DISTRICTS.map((s) => <option key={s}>{s}</option>)}</select>
        <input name="amin" defaultValue={v(sp, "amin")} placeholder="Age min" className={`${sel} w-20`} />
        <input name="amax" defaultValue={v(sp, "amax")} placeholder="Age max" className={`${sel} w-20`} />
        <button className="rounded-md bg-stone-800 px-4 py-1.5 text-sm text-white">Filter</button>
        <Link href="/admin/profiles" className="px-2 py-1.5 text-sm text-stone-500 underline">Reset</Link>
      </form>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-stone-50 text-left text-stone-600">
            <tr><th className="p-2">ID</th><th>Name</th><th>Sex</th><th>Age</th><th>Height</th><th>Religion</th><th>District</th><th>Phone</th><th>Status</th><th>Quick action</th><th></th></tr>
          </thead>
          <tbody>
            {res.rows.map((p) => (
              <tr key={p.id} className="border-t border-stone-100 hover:bg-rose-50/40">
                <td className="p-2 font-mono text-xs">{p.code}{p.is_demo && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800">demo</span>}{p.featured && " ★"}</td>
                <td className="font-medium">{p.full_name}</td>
                <td>{p.gender === "female" ? "F" : "M"}</td>
                <td>{p.age}</td>
                <td>{heightLabel(p.height_cm)}</td>
                <td>{p.religion}</td>
                <td>{p.district}</td>
                <td>{p.contact_phone}</td>
                <td><span className={`rounded px-2 py-0.5 text-xs ${BADGE[p.status]}`}>{p.status}</span></td>
                <td>
                  <form action={adminSetStatusAction} className="flex gap-1">
                    <input type="hidden" name="id" value={p.id} />
                    {p.status !== "verified" && <button name="status" value="verified" className="rounded bg-emerald-600 px-2 py-0.5 text-xs text-white">Approve</button>}
                    {p.status === "verified" && <button name="status" value="paused" className="rounded bg-stone-500 px-2 py-0.5 text-xs text-white">Pause</button>}
                  </form>
                </td>
                <td className="whitespace-nowrap pr-2 text-right">
                  <Link href={`/admin/profiles/${p.id}`} className="text-rose-700 hover:underline">Edit</Link>
                  {" · "}
                  <Link href={`/profile/${p.code}`} target="_blank" className="text-stone-500 hover:underline">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={res.page} pages={res.pages} base="/admin/profiles" sp={sp} />
    </div>
  );
}
