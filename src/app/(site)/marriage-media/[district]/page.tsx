import { freePhotos } from "@/lib/profiles";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProfileCard, Pagination } from "@/components/ProfileCard";
import { searchProfiles } from "@/lib/profiles";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { districtFromSlug } from "@/lib/seo";
import { one } from "@/lib/db";

type Props = { params: Promise<{ district: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = districtFromSlug((await params).district);
  if (!d) return {};
  return {
    title: `Marriage Media in ${d} | Verified Bride & Groom in ${d} | ARGG`,
    description: `Find verified brides and grooms in ${d}, Bangladesh. Every profile is interviewed by ARGG Marriage Media. Free registration, private contact details, trusted matchmaking in ${d}.`,
    alternates: { canonical: `/marriage-media/${(await params).district}` },
  };
}

export default async function DistrictPage({ params, searchParams }: Props) {
  const { district } = await params;
  const d = districtFromSlug(district);
  if (!d) notFound();
  const sp = { ...(await searchParams), district: d };
  const [s, tr, res, c] = await Promise.all([
    getSession(), getT(), searchProfiles(sp, { publicOnly: true }),
    one<{ b: string; g: string }>("select count(*) filter (where gender='female') b, count(*) filter (where gender='male') g from profiles where status='verified' and district=$1", [d]),
  ]);
  const { t, opt, num } = tr;
  const pageSp = { ...(await searchParams) };
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10">
      <nav className="mb-3 text-sm text-stone-500"><Link href="/" className="hover:underline">{t("navHome")}</Link> › <Link href="/marriage-media" className="hover:underline">{t("mmBrowse")}</Link> › {opt(d)}</nav>
      <h1 className="text-3xl font-bold text-rose-800">{t("mmIn", { d: opt(d) })}</h1>
      <p className="mt-2 max-w-3xl text-stone-600">{t("mmInSub", { d: opt(d) })}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href={`/search?district=${encodeURIComponent(d)}&lf=bride`} className="rounded-md bg-pink-100 px-3 py-1.5 font-medium text-pink-800">{t("brides")} ({num(c?.b ?? 0)})</Link>
        <Link href={`/search?district=${encodeURIComponent(d)}&lf=groom`} className="rounded-md bg-sky-100 px-3 py-1.5 font-medium text-sky-800">{t("grooms")} ({num(c?.g ?? 0)})</Link>
        <Link href="/register" className="rounded-md bg-rose-700 px-3 py-1.5 font-medium text-white">{t("registerFree")}</Link>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {res.rows.map((p) => <ProfileCard key={p.id} p={p} showPhoto={!!s || freePhotos(p)} tr={tr} />)}
      </div>
      {res.rows.length === 0 && <p className="mt-8 rounded-xl bg-white p-8 text-center text-stone-500 ring-1 ring-rose-100">{t("noResults")}</p>}
      <Pagination page={res.page} pages={res.pages} base={`/marriage-media/${district}`} sp={pageSp} tr={tr} />
    </main>
  );
}
