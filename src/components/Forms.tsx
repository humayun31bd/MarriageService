"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { DISTRICTS, RELIGIONS, MARITAL, EDUCATION, PROFESSIONS, COUNTRIES, FAMILY_TYPES, INCOME, POSTED_BY, STATUSES } from "@/lib/options.mjs";

type Action = (s: FormState, f: FormData) => Promise<FormState>;
type P = Record<string, unknown> | null;

const inp = "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";
const val = (p: P, k: string) => {
  const v = p?.[k];
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return v == null ? "" : String(v);
};

function F({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`block text-sm ${wide ? "sm:col-span-2" : ""}`}><span className="mb-1 block font-medium text-stone-700">{label}</span>{children}</label>;
}
function S({ name, p, options, required, blank = "Select" }: { name: string; p: P; options: readonly string[]; required?: boolean; blank?: string }) {
  return (
    <select name={name} defaultValue={val(p, name)} required={required} className={inp}>
      <option value="">{blank}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export function Notice({ state }: { state: FormState }) {
  if (state?.error) return <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{state.error}</p>;
  if (state?.ok) return <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-emerald-200">{state.ok}</p>;
  return null;
}

export function ProfileForm({ action, profile, mode, submitLabel }: { action: Action; profile: P; mode: "register" | "member" | "admin"; submitLabel: string }) {
  const [state, run, pending] = useActionState(action, undefined);
  const p = profile;
  return (
    <form action={run} className="space-y-6">
      {p?.id != null && <input type="hidden" name="id" value={String(p.id)} />}
      <Notice state={state} />

      {mode === "register" && (
        <fieldset className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-rose-100 sm:grid-cols-2">
          <legend className="px-1 font-semibold text-rose-800">Account</legend>
          <F label="Email (optional)"><input name="email" type="email" className={inp} /></F>
          <F label="Password * (min 8)"><input name="password" type="password" minLength={8} required className={inp} /></F>
        </fieldset>
      )}

      <fieldset className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-rose-100 sm:grid-cols-2">
        <legend className="px-1 font-semibold text-rose-800">Basic information</legend>
        <F label="Full name * (never shown publicly)"><input name="full_name" defaultValue={val(p, "full_name")} required className={inp} /></F>
        <F label="Profile created by"><S name="posted_by" p={p} options={POSTED_BY} /></F>
        <F label="Gender *">
          <select name="gender" defaultValue={val(p, "gender")} required className={inp}>
            <option value="">Select</option><option value="male">Male (Groom)</option><option value="female">Female (Bride)</option>
          </select>
        </F>
        <F label="Date of birth *"><input name="dob" type="date" defaultValue={val(p, "dob")} required className={inp} /></F>
        <F label="Height (cm)"><input name="height_cm" type="number" min={120} max={220} defaultValue={val(p, "height_cm")} className={inp} placeholder="e.g. 165" /></F>
        <F label="Marital status *"><S name="marital_status" p={p} options={MARITAL} required /></F>
        <F label="Religion *"><S name="religion" p={p} options={RELIGIONS} required /></F>
        <F label="Home district"><S name="district" p={p} options={DISTRICTS} /></F>
        <F label="Currently living in"><S name="country" p={p} options={COUNTRIES} blank="Bangladesh" /></F>
      </fieldset>

      <fieldset className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-rose-100 sm:grid-cols-2">
        <legend className="px-1 font-semibold text-rose-800">Education, work and family</legend>
        <F label="Education"><S name="education" p={p} options={EDUCATION} /></F>
        <F label="Profession"><S name="profession" p={p} options={PROFESSIONS} /></F>
        <F label="Monthly income (private)"><S name="income_range" p={p} options={INCOME} /></F>
        <F label="Family type"><S name="family_type" p={p} options={FAMILY_TYPES} /></F>
        <F label="Father's occupation"><input name="father_occupation" defaultValue={val(p, "father_occupation")} className={inp} /></F>
        <F label="Siblings"><input name="siblings" defaultValue={val(p, "siblings")} className={inp} placeholder="e.g. 1 brother, 2 sisters" /></F>
        <F label="About me" wide><textarea name="about" rows={3} defaultValue={val(p, "about")} className={inp} /></F>
        <F label="Partner expectation" wide><textarea name="partner_expectation" rows={3} defaultValue={val(p, "partner_expectation")} className={inp} /></F>
      </fieldset>

      <fieldset className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-rose-100 sm:grid-cols-2">
        <legend className="px-1 font-semibold text-rose-800">Contact and photo (private)</legend>
        <F label={mode === "register" ? "Mobile number * (used for login)" : "Phone *"}><input name="contact_phone" defaultValue={val(p, "contact_phone")} required className={inp} placeholder="01XXXXXXXXX" /></F>
        <F label="Contact email"><input name="contact_email" type="email" defaultValue={val(p, "contact_email")} className={inp} /></F>
        {mode !== "register" && (
          <F label="Main photo (JPEG/PNG/WebP, max 5 MB)" wide>
            <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
            {mode === "admin" && Boolean(p?.photo_key) && <span className="mt-1 flex items-center gap-2 text-xs"><input type="checkbox" name="remove_photo" /> Remove current photo</span>}
          </F>
        )}
        <p className="text-xs text-stone-500 sm:col-span-2">Your phone, email and full name are never shown to other members. Our office releases contact details only after both families agree.</p>
      </fieldset>

      {mode === "admin" && (
        <fieldset className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-amber-200 sm:grid-cols-2">
          <legend className="px-1 font-semibold text-amber-800">Admin</legend>
          <F label="Status"><S name="status" p={p ?? { status: "verified" }} options={STATUSES} /></F>
          <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" name="featured" defaultChecked={Boolean(p?.featured)} /> Featured on home page</label>
        </fieldset>
      )}

      {mode === "register" && (
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="consent" className="mt-1" />
          <span>I confirm the information is true and I consent to an interview by ARGG Marriage Media before my profile is published.</span></label>
      )}

      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-md bg-rose-700 px-6 py-2.5 font-semibold text-white hover:bg-rose-800 disabled:opacity-60">{pending ? "Saving..." : submitLabel}</button>
        <Notice state={state} />
      </div>
    </form>
  );
}

export function SimpleForm({ action, children, className = "space-y-3", submit }: { action: Action; children: React.ReactNode; className?: string; submit: string }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className={className}>
      <Notice state={state} />
      {children}
      <button disabled={pending} className="w-full rounded-md bg-rose-700 px-4 py-2.5 font-semibold text-white hover:bg-rose-800 disabled:opacity-60">{pending ? "Please wait..." : submit}</button>
    </form>
  );
}
