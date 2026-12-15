import { freePhotos } from "@/lib/profiles";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProfileByCode, heightLabel } from "@/lib/profiles";
import { getSession, isStaff } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { q, one } from "@/lib/db";
import { ReactButtons } from "@/components/MatchCards";
import { VerifiedBadge } from "@/components/MemberNav";
import { Avatar } from "@/components/ProfileCard";
import { InquiryForm } from "@/components/InquiryForm";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const p = await getProfileByCode(code);
  if (!p || p.status !== "verified") return { title: "Profile | ARGG Marriage Media", robots: { index: false } };
  const who = p.gender === "female" ? "Bride" : "Groom";
  return {
    title: `${who} ${p.code}, ${p.age}, ${p.religion}, ${p.district ?? p.country} | ARGG Marriage Media`,
    description: `${p.age} year old ${p.religion} ${who.toLowerCase()} from ${p.district ?? p.country}, ${p.profession ?? ""}. Interview verified profile on ARGG Marriage Media.`,
  };
}

export default async function ProfilePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [p, s, tr] = await Promise.all([getProfileByCode(code), getSession(), getT()]);
  const { t, opt, num } = tr;
  const staff = isStaff(s);
  const own = !!s && p?.user_id === s.uid;
  if (!p || (p.status !== "verified" && !staff && !own)) notFound();
  if (!staff && !own) await q("update profiles set views = views + 1 where id=$1", [p.id]);
  const photos = s || freePhotos(p) ? await q<{ id: number }>("select id from profile_photos where profile_id=$1 and status='approved' order by is_main desc, id", [p.id]) : [];
  const verified = !!(await one("select 1 from interviews where profile_id=$1 and outcome='approved'", [p.id]));
  const viewer = s && !staff && !own ? await one<{ id: number; gender: string; status: string }>("select id, gender, status from profiles where user_id=$1", [s.uid]) : undefined;
  let reaction: string | null = null;
  if (viewer) {
    const r = await one<{ action: string }>("select action from interests where from_profile=$1 and to_profile=$2 order by (action='interested') desc, (action='skip') desc limit 1", [viewer.id, p.id]);
    reaction = r ? ({ interested: "interested", shortlist: "shortlisted", skip: "skipped" } as Record<string, string>)[r.action] : null;
  }
  const canReact = viewer && viewer.status === "verified" && viewer.gender !== p.gender && p.status === "verified";

  const sections: [string, [string, string | null | undefined][]][] = [
    [t("basicInfo"), [[t("profileId"), p.code], [t("lookingFor"), p.gender === "female" ? t("groom") : t("bride")], [t("age"), t("ageYears", { n: p.age })], [t("height"), num(heightLabel(p.height_cm))], [t("marital"), opt(p.marital_status)], [t("religion"), opt(p.religion)], [t("createdBy"), opt(p.posted_by)]]],
    [t("location"), [[t("homeDistrict"), opt(p.district)], [t("livingIn"), opt(p.country)]]],
    [t("eduCareer"), [[t("education"), opt(p.education)], [t("profession"), opt(p.profession)]]],
    [t("family"), [[t("familyType"), opt(p.family_type)], [t("fatherOcc"), p.father_occupation], [t("siblings"), p.siblings]]],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link href="/search" className="text-sm text-rose-700 hover:underline">{t("backToSearch")}</Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="overflow-hidden rounded-xl bg-white ring-1 ring-rose-100">
<div className="relative"><Avatar p={p} showPhoto={!!s || freePhotos(p)} className="aspect-square w-full" />{p.is_demo && <span className="absolute bottom-2 right-2 rounded bg-black/60 px-2 py-0.5 text-xs font-medium text-white">Sample profile · AI photo</span>}</div>
            <div className="p-4 text-center">
              <h1 className="text-xl font-bold text-rose-800">{t("id")}: {p.code}</h1>
              <p className="text-sm text-stone-600">{num(p.age)} {t("yrs")} · {num(heightLabel(p.height_cm))} · {opt(p.religion)}</p>
              {verified ? <div className="mt-2"><VerifiedBadge /></div> : p.status === "verified" && <p className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">{t("interviewVerified")}</p>}
              {canReact && <div className="mt-3 flex justify-center"><ReactButtons id={p.id} done={reaction} /></div>}
              {viewer && viewer.status !== "verified" && <p className="mt-3 text-xs text-stone-500"><Link href="/dashboard/interview" className="text-rose-700 underline">Complete your interview</Link> to send interest.</p>}
              {!s && <p className="mt-3 text-xs text-stone-500"><Link href="/login" className="text-rose-700 underline">{t("login")}</Link> {t("loginToSeePhotos")}</p>}
            </div>
          </div>
          {photos.length > 1 && (
            <div className="grid grid-cols-3 gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photos.slice(1).map((ph) => <a key={ph.id} href={`/api/photo/${ph.id}`} target="_blank"><img src={`/api/photo/${ph.id}`} alt="" className="aspect-square w-full rounded-lg object-cover ring-1 ring-rose-100" /></a>)}
            </div>
          )}
          {staff && (
            <div className="rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
              <p className="font-semibold text-amber-900">Staff view</p>
              <p>Name: {p.full_name}</p><p>Phone: {p.contact_phone}</p><p>Email: {p.contact_email ?? "-"}</p><p>Status: {p.status}</p>
              <Link href={`/admin/profiles/${p.id}`} className="mt-2 inline-block font-medium text-amber-900 underline">Edit in admin</Link>
            </div>
          )}
          {!own && (
            <div className="rounded-xl bg-white p-4 ring-1 ring-rose-100">
              <h2 className="font-semibold text-rose-800">{t("interested")}</h2>
              <p className="mb-3 text-xs text-stone-500">{t("interestedSub")}</p>
              <InquiryForm code={p.code} L={{ submit: t("requestContact"), name: t("yourName"), phone: t("phonePh"), email: t("emailOpt"), message: t("yourMessage") }} />
            </div>
          )}
        </aside>
        <section className="space-y-4">
          {sections.map(([title, rows]) => (
            <div key={title} className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
              <h2 className="mb-3 border-b border-rose-100 pb-2 font-semibold text-rose-800">{title}</h2>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-dashed border-stone-100 pb-1"><dt className="text-stone-500">{k}</dt><dd className="text-right font-medium">{v || "-"}</dd></div>)}
              </dl>
            </div>
          ))}
          {p.about && <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100"><h2 className="mb-2 font-semibold text-rose-800">{t("about")}</h2><p className="whitespace-pre-line text-sm text-stone-700">{p.about}</p></div>}
          {p.partner_expectation && <div className="rounded-xl bg-white p-5 ring-1 ring-rose-100"><h2 className="mb-2 font-semibold text-rose-800">{t("expectation")}</h2><p className="whitespace-pre-line text-sm text-stone-700">{p.partner_expectation}</p></div>}
          <p className="rounded-xl bg-rose-50 p-4 text-xs text-stone-600 ring-1 ring-rose-100">{t("contactPrivate")}</p>
        </section>
      </div>
    </main>
  );
}
