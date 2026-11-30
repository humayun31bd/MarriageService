import { DISTRICTS, RELIGIONS, MARITAL, PROFESSIONS, EDUCATION, COUNTRIES } from "@/lib/options.mjs";
import { HEIGHT_OPTIONS } from "@/lib/profiles";

type SP = Record<string, string | string[] | undefined>;
const v = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

const sel = "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";

function Select({ name, label, options, sp, any = "Any" }: { name: string; label: string; options: (string | { v: string | number; l: string })[]; sp: SP; any?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-stone-700">{label}</span>
      <select name={name} defaultValue={v(sp, name)} className={sel}>
        <option value="">{any}</option>
        {options.map((o) => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </label>
  );
}

const ages = Array.from({ length: 43 }, (_, i) => String(18 + i));

export function QuickSearch({ sp = {} }: { sp?: SP }) {
  return (
    <form action="/search" className="grid gap-3 rounded-2xl bg-white/95 p-5 shadow-xl ring-1 ring-rose-100 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
      <Select name="lf" label="Looking for" options={[{ v: "bride", l: "Bride (Patri)" }, { v: "groom", l: "Groom (Patro)" }]} sp={sp} any="Bride or Groom" />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">Age</span>
        <div className="flex gap-1">
          <select name="amin" defaultValue={v(sp, "amin")} className={sel}><option value="">From</option>{ages.map((a) => <option key={a}>{a}</option>)}</select>
          <select name="amax" defaultValue={v(sp, "amax")} className={sel}><option value="">To</option>{ages.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
      </label>
      <Select name="religion" label="Religion" options={RELIGIONS} sp={sp} />
      <Select name="marital" label="Marital status" options={MARITAL} sp={sp} />
      <Select name="district" label="District" options={DISTRICTS} sp={sp} />
      <button className="rounded-md bg-rose-700 px-4 py-2.5 font-semibold text-white hover:bg-rose-800">Search</button>
    </form>
  );
}

export function AdvancedSearch({ sp }: { sp: SP }) {
  return (
    <form action="/search" className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-rose-100">
      <h3 className="font-semibold text-rose-800">Search Partner</h3>
      <Select name="lf" label="Looking for" options={[{ v: "bride", l: "Bride" }, { v: "groom", l: "Groom" }]} sp={sp} any="Both" />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">Age range</span>
        <div className="flex gap-1">
          <select name="amin" defaultValue={v(sp, "amin")} className={sel}><option value="">From</option>{ages.map((a) => <option key={a}>{a}</option>)}</select>
          <select name="amax" defaultValue={v(sp, "amax")} className={sel}><option value="">To</option>{ages.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">Height range</span>
        <div className="flex gap-1">
          <select name="hmin" defaultValue={v(sp, "hmin")} className={sel}><option value="">Min</option>{HEIGHT_OPTIONS.map((h) => <option key={h.cm} value={h.cm}>{h.label}</option>)}</select>
          <select name="hmax" defaultValue={v(sp, "hmax")} className={sel}><option value="">Max</option>{HEIGHT_OPTIONS.map((h) => <option key={h.cm} value={h.cm}>{h.label}</option>)}</select>
        </div>
      </label>
      <Select name="religion" label="Religion" options={RELIGIONS} sp={sp} />
      <Select name="marital" label="Marital status" options={MARITAL} sp={sp} />
      <Select name="district" label="District" options={DISTRICTS} sp={sp} />
      <Select name="country" label="Living in" options={COUNTRIES} sp={sp} />
      <Select name="profession" label="Profession" options={PROFESSIONS} sp={sp} />
      <Select name="education" label="Education" options={EDUCATION} sp={sp} />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">Profile ID or keyword</span>
        <input name="q" defaultValue={v(sp, "q")} className={sel} placeholder="e.g. 1794850008340" />
      </label>
      <Select name="sort" label="Sort by" options={[{ v: "new", l: "Newest first" }, { v: "age_asc", l: "Age: young to old" }, { v: "age_desc", l: "Age: old to young" }, { v: "popular", l: "Most viewed" }]} sp={sp} any="Default" />
      <div className="flex gap-2">
        <button className="flex-1 rounded-md bg-rose-700 px-4 py-2 font-semibold text-white hover:bg-rose-800">Search</button>
        <a href="/search" className="rounded-md px-3 py-2 text-sm text-stone-600 ring-1 ring-stone-300 hover:bg-stone-50">Reset</a>
      </div>
    </form>
  );
}
