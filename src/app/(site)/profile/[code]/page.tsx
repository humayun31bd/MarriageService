import Link from "next/link";
import { notFound } from "next/navigation";
import { getProfileByCode, heightLabel } from "@/lib/profiles";
import { getSession, isStaff } from "@/lib/auth";
import { q } from "@/lib/db";
import { Avatar } from "@/components/ProfileCard";
import { InquiryForm } from "@/components/InquiryForm";

export default async function ProfilePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [p, s] = await Promise.all([getProfileByCode(code), getSession()]);
  const staff = isStaff(s);
  const own = !!s && p?.user_id === s.uid;
  if (!p || (p.status !== "verified" && !staff && !own)) notFound();
  if (!staff && !own) await q("update profiles set views = views + 1 where id=$1", [p.id]);

  const sections: [string, [string, string | null | undefined][]][] = [
    ["Basic Information", [["Profile ID", p.code], ["Looking for", p.gender === "female" ? "Groom" : "Bride"], ["Age", `${p.age} years`], ["Height", heightLabel(p.height_cm)], ["Marital status", p.marital_status], ["Religion", p.religion], ["Profile created by", p.posted_by]]],
    ["Location", [["Home district", p.district], ["Living in", p.country]]],
    ["Education & Career", [["Education", p.education], ["Profession", p.profession]]],
    ["Family", [["Family type", p.family_type], ["Father's occupation", p.father_occupation], ["Siblings", p.siblings]]],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link href="/search" className="text-sm text-rose-700 hover:underline">← Back to search</Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="overflow-hidden rounded-xl bg-white ring-1 ring-rose-100">
            <Avatar p={p} showPhoto={!!s} className="aspect-square w-full" />
            <div className="p-4 text-center">
              <h1 className="text-xl font-bold text-rose-800">ID: {p.code}</h1>
              <p className="text-sm text-stone-600">{p.age} yrs · {heightLabel(p.height_cm)} · {p.religion}</p>
              {p.status === "verified" && <p className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">✓ Interview verified</p>}
              {!s && <p className="mt-3 text-xs text-stone-500"><Link href="/login" className="text-rose-700 underline">Login</Link> to see photos.</p>}
            </div>
          </div>
          {staff && (
            <div className="rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
              <p className="font-semibold text-amber-900">Staff view</p>
              <p>Name: {p.full_name}</p><p>Phone: {p.contact_phone}</p><p>Email: {p.contact_email ?? "-"}</p><p>Status: {p.status}</p>
              <Link href={`/admin/profiles/${p.id}`} className="mt-2 inline-block font-medium text-amber-900 underline">Edit in admin</Link>
            </div>
          )}
          {!own && (
            <div className="rounded-xl bg-white p-4 ring-1 ring-rose-100">
              <h2 className="font-semibold text-rose-800">Interested in this profile?</h2>
              <p className="mb-3 text-xs text-stone-500">Leave your number. Our office will contact you and arrange communication with the family if both sides agree.</p>
              <InquiryForm code={p.code} />
            </div>
          )}
        </aside>
        <section className="space-y-4">
          {sections.map(([title, rows]) => (
            <div key={title} className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
              <h2 className="mb-3 border-b border-rose-100 pb-2 font-semibold text-rose-800">{title}</h2>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-dashed border-stone-100 pb-1"><dt className="text-stone-500">{k}</dt><dd className="text-right font-medium capitalize-first">{v || "-"}</dd></div>)}
              </dl>
            </div>
          ))}
          {p.about && <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100"><h2 className="mb-2 font-semibold text-rose-800">About</h2><p className="whitespace-pre-line text-sm text-stone-700">{p.about}</p></div>}
          {p.partner_expectation && <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100"><h2 className="mb-2 font-semibold text-rose-800">Partner Expectation</h2><p className="whitespace-pre-line text-sm text-stone-700">{p.partner_expectation}</p></div>}
          <p className="rounded-xl bg-rose-50 p-4 text-xs text-stone-600 ring-1 ring-rose-100">Contact details are private. ARGG Marriage Media releases them only after both families agree.</p>
        </section>
      </div>
    </main>
  );
}
