import { DISTRICTS, RELIGIONS, MARITAL, PROFESSIONS, EDUCATION, COUNTRIES } from "@/lib/options.mjs";
import { HEIGHT_OPTIONS } from "@/lib/profiles";
import type { makeT } from "@/lib/i18n";

type T = ReturnType<typeof makeT>;
type SP = Record<string, string | string[] | undefined>;
const v = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

const sel = "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";

function Select({ name, label, options, sp, any, tr }: { name: string; label: string; options: (string | { v: string | number; l: string })[]; sp: SP; any: string; tr: T }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-stone-700">{label}</span>
      <select name={name} defaultValue={v(sp, name)} className={sel}>
        <option value="">{any}</option>
        {options.map((o) => typeof o === "string" ? <option key={o} value={o}>{tr.opt(o)}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </label>
  );
}

const ages = Array.from({ length: 43 }, (_, i) => String(18 + i));

function AgeRange({ sp, tr, label }: { sp: SP; tr: T; label: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-stone-700">{label}</span>
      <div className="flex gap-1">
        <select name="amin" defaultValue={v(sp, "amin")} className={sel}><option value="">{tr.t("from")}</option>{ages.map((a) => <option key={a} value={a}>{tr.num(a)}</option>)}</select>
        <select name="amax" defaultValue={v(sp, "amax")} className={sel}><option value="">{tr.t("to")}</option>{ages.map((a) => <option key={a} value={a}>{tr.num(a)}</option>)}</select>
      </div>
    </label>
  );
}

export function QuickSearch({ sp = {}, tr }: { sp?: SP; tr: T }) {
  const { t } = tr;
  return (
    <form action="/search" className="grid gap-3 rounded-2xl bg-white/95 p-5 shadow-xl ring-1 ring-rose-100 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
      <Select name="lf" label={t("lookingFor")} options={[{ v: "bride", l: t("bride") }, { v: "groom", l: t("groom") }]} sp={sp} any={t("brideOrGroom")} tr={tr} />
      <AgeRange sp={sp} tr={tr} label={t("age")} />
      <Select name="religion" label={t("religion")} options={RELIGIONS} sp={sp} any={t("any")} tr={tr} />
      <Select name="marital" label={t("marital")} options={MARITAL} sp={sp} any={t("any")} tr={tr} />
      <Select name="district" label={t("district")} options={DISTRICTS} sp={sp} any={t("any")} tr={tr} />
      <button className="rounded-md bg-rose-700 px-4 py-2.5 font-semibold text-white hover:bg-rose-800">{t("search")}</button>
    </form>
  );
}

export function AdvancedSearch({ sp, tr }: { sp: SP; tr: T }) {
  const { t, num } = tr;
  return (
    <form action="/search" className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-rose-100">
      <h3 className="font-semibold text-rose-800">{t("searchPartner")}</h3>
      <Select name="lf" label={t("lookingFor")} options={[{ v: "bride", l: t("bride") }, { v: "groom", l: t("groom") }]} sp={sp} any={t("both")} tr={tr} />
      <AgeRange sp={sp} tr={tr} label={t("ageRange")} />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("heightRange")}</span>
        <div className="flex gap-1">
          <select name="hmin" defaultValue={v(sp, "hmin")} className={sel}><option value="">{t("min")}</option>{HEIGHT_OPTIONS.map((h) => <option key={h.cm} value={h.cm}>{num(h.label)}</option>)}</select>
          <select name="hmax" defaultValue={v(sp, "hmax")} className={sel}><option value="">{t("max")}</option>{HEIGHT_OPTIONS.map((h) => <option key={h.cm} value={h.cm}>{num(h.label)}</option>)}</select>
        </div>
      </label>
      <Select name="religion" label={t("religion")} options={RELIGIONS} sp={sp} any={t("any")} tr={tr} />
      <Select name="marital" label={t("marital")} options={MARITAL} sp={sp} any={t("any")} tr={tr} />
      <Select name="district" label={t("district")} options={DISTRICTS} sp={sp} any={t("any")} tr={tr} />
      <Select name="country" label={t("livingIn")} options={COUNTRIES} sp={sp} any={t("any")} tr={tr} />
      <Select name="profession" label={t("profession")} options={PROFESSIONS} sp={sp} any={t("any")} tr={tr} />
      <Select name="education" label={t("education")} options={EDUCATION} sp={sp} any={t("any")} tr={tr} />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("keyword")}</span>
        <input name="q" defaultValue={v(sp, "q")} className={sel} placeholder="1794850008340" />
      </label>
      <Select name="sort" label={t("sortBy")} options={[{ v: "new", l: t("sortNew") }, { v: "age_asc", l: t("sortAgeAsc") }, { v: "age_desc", l: t("sortAgeDesc") }, { v: "popular", l: t("sortPopular") }]} sp={sp} any={t("sortDefault")} tr={tr} />
      <div className="flex gap-2">
        <button className="flex-1 rounded-md bg-rose-700 px-4 py-2 font-semibold text-white hover:bg-rose-800">{t("search")}</button>
        <a href="/search" className="rounded-md px-3 py-2 text-sm text-stone-600 ring-1 ring-stone-300 hover:bg-stone-50">{t("reset")}</a>
      </div>
    </form>
  );
}
