import { one } from "@/lib/db";
import { loadMember, MemberNav } from "@/components/MemberNav";
import { SimpleForm } from "@/components/Forms";
import { savePreferencesAction } from "@/app/member-actions";
import { DISTRICTS, RELIGIONS, MARITAL, EDUCATION, PROFESSIONS, FAMILY_TYPES } from "@/lib/options.mjs";
import { HEIGHT_OPTIONS } from "@/lib/profiles";

export const metadata = { title: "Partner preferences | ARGG Marriage Media", robots: { index: false } };

const inp = "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm";
type Pr = Record<string, unknown> & { marital?: string[]; religions?: string[]; professions?: string[]; districts?: string[] };

function Checks({ name, options, value }: { name: string; options: readonly string[]; value?: string[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {options.map((o) => <label key={o} className="flex items-center gap-1.5 text-sm"><input type="checkbox" name={name} value={o} defaultChecked={value?.includes(o)} /> {o}</label>)}
    </div>
  );
}
function Weight({ name, value }: { name: string; value: unknown }) {
  return (
    <label className="flex items-center gap-2 text-xs text-stone-500">How important?
      <select name={name} defaultValue={String(value ?? 5)} className="rounded border border-stone-300 px-1 py-0.5">
        <option value="0">Not important</option><option value="2">A little</option><option value="5">Important</option><option value="8">Very important</option><option value="10">Essential</option>
      </select>
    </label>
  );
}
function Box({ title, children, w }: { title: string; children: React.ReactNode; w?: React.ReactNode }) {
  return <fieldset className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-rose-100"><div className="flex flex-wrap items-center justify-between gap-2"><legend className="font-semibold text-rose-800">{title}</legend>{w}</div>{children}</fieldset>;
}

export default async function PreferencesPage() {
  const p = await loadMember();
  const pr: Pr = (await one<Pr>("select * from preferences where profile_id=$1", [p.id])) ?? { religion_hard: true };
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/preferences" />
      <div>
        <h1 className="text-2xl font-bold text-rose-800">Partner preferences</h1>
        <p className="text-sm text-stone-600">Tell us what you are looking for. Age, marital status and religion are strict filters. Other items are scored by how important you say they are. Your daily suggestions update within a few minutes of saving.</p>
      </div>
      <SimpleForm action={savePreferencesAction} submit="Save preferences" className="space-y-4">
        <Box title="Age (strict)">
          <div className="flex items-center gap-2 text-sm">
            <input name="age_min" type="number" min={18} max={80} defaultValue={String(pr.age_min ?? "")} placeholder="From" className={inp + " max-w-28"} /> to
            <input name="age_max" type="number" min={18} max={80} defaultValue={String(pr.age_max ?? "")} placeholder="To" className={inp + " max-w-28"} /> years
          </div>
        </Box>
        <Box title="Marital status (strict)"><Checks name="marital" options={MARITAL} value={pr.marital} /><p className="text-xs text-stone-500">Leave all unticked for any.</p></Box>
        <Box title="Religion">
          <Checks name="religions" options={RELIGIONS} value={pr.religions} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="religion_hard" defaultChecked={pr.religion_hard !== false} /> Only show these religions (strict)</label>
        </Box>
        <Box title="Height" w={<Weight name="height_w" value={pr.height_w} />}>
          <div className="flex items-center gap-2 text-sm">
            <select name="height_min" defaultValue={String(pr.height_min ?? "")} className={inp}><option value="">Any</option>{HEIGHT_OPTIONS.map((h) => <option key={h.cm} value={h.cm}>{h.label}</option>)}</select> to
            <select name="height_max" defaultValue={String(pr.height_max ?? "")} className={inp}><option value="">Any</option>{HEIGHT_OPTIONS.map((h) => <option key={h.cm} value={h.cm}>{h.label}</option>)}</select>
          </div>
        </Box>
        <Box title="Minimum education" w={<Weight name="education_w" value={pr.education_w} />}>
          <select name="education_min" defaultValue={String(pr.education_min ?? "")} className={inp}><option value="">Any</option>{EDUCATION.filter((e) => e !== "Other").map((e) => <option key={e}>{e}</option>)}</select>
        </Box>
        <Box title="Profession" w={<Weight name="profession_w" value={pr.profession_w ?? 3} />}><Checks name="professions" options={PROFESSIONS} value={pr.professions} /></Box>
        <Box title="Location (home district)" w={<Weight name="location_w" value={pr.location_w ?? 4} />}>
          <select name="districts" multiple size={8} defaultValue={pr.districts ?? []} className={inp}>
            <option value="Abroad">Living abroad</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <p className="text-xs text-stone-500">Hold Ctrl (or Cmd) to choose several. Leave empty for anywhere.</p>
        </Box>
        <Box title="Family type" w={<Weight name="family_w" value={pr.family_w ?? 2} />}>
          <select name="family_type" defaultValue={String(pr.family_type ?? "")} className={inp}><option value="">Any</option>{FAMILY_TYPES.map((f) => <option key={f}>{f}</option>)}</select>
        </Box>
      </SimpleForm>
    </main>
  );
}
