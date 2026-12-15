import { freePhotos } from "@/lib/profiles";
import Link from "next/link";
import { QuickSearch } from "@/components/SearchForms";
import { ProfileCard, Pagination } from "@/components/ProfileCard";
import { searchProfiles } from "@/lib/profiles";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { q, one } from "@/lib/db";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [s, tr, res, stats, pk] = await Promise.all([
    getSession(),
    getT(),
    searchProfiles(sp, { publicOnly: true, pageSize: 12 }),
    one<{ total: string; brides: string; grooms: string; districts: string }>(
      "select count(*) total, count(*) filter (where gender='female') brides, count(*) filter (where gender='male') grooms, count(distinct district) districts from profiles where status='verified'"),
    q<{ id: number; name: string; description: string; price_bdt: string; duration_days: number; region: string }>("select * from packages where active order by sort limit 4"),
  ]);
  const { t, num } = tr;
  const fmt = (n: string | undefined) => num(Number(n ?? 0).toLocaleString("en-US"));
  return (
    <main>
      <section className="relative overflow-hidden bg-gradient-to-br from-rose-800 via-rose-700 to-pink-600 text-white">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_20%_20%,white_2px,transparent_2px)] [background-size:28px_28px]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-14 text-center">
          <p className="text-sm uppercase tracking-widest text-rose-100">{t("heroKicker")}</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">{t("heroTitle")}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-rose-100">{t("heroText", { n: Number(stats?.total ?? 0).toLocaleString("en-US"), d: stats?.districts ?? 0 })}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/register" className="rounded-md bg-white px-6 py-3 font-semibold text-rose-800 hover:bg-rose-50">{t("registerFree")}</Link>
            <Link href="/search" className="rounded-md px-6 py-3 font-semibold ring-1 ring-white/70 hover:bg-white/10">{t("browse")}</Link>
          </div>
        </div>
      </section>

      <section className="relative mx-auto -mt-16 max-w-6xl px-4"><QuickSearch tr={tr} /></section>

      <section className="mx-auto grid max-w-5xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-4">
        {([[t("statVerified"), stats?.total], [t("statBrides"), stats?.brides], [t("statGrooms"), stats?.grooms], [t("statDistricts"), stats?.districts]] as const).map(([l, n]) => (
          <div key={l} className="rounded-xl bg-white p-4 text-center ring-1 ring-rose-100">
            <div className="text-2xl font-bold text-rose-700">{fmt(n)}</div>
            <div className="text-sm text-stone-500">{l}</div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-stone-800">{t("recent")}</h2>
            <p className="text-sm text-stone-500">{t("recentSub")}</p>
          </div>
          <div className="flex gap-2 text-sm">
            <Link href="/search?lf=bride" className="rounded-md bg-pink-100 px-3 py-1.5 font-medium text-pink-800">{t("brides")}</Link>
            <Link href="/search?lf=groom" className="rounded-md bg-sky-100 px-3 py-1.5 font-medium text-sky-800">{t("grooms")}</Link>
            <Link href="/search" className="rounded-md bg-rose-700 px-3 py-1.5 font-medium text-white">{t("viewAll")}</Link>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {res.rows.map((p) => <ProfileCard key={p.id} p={p} showPhoto={!!s || freePhotos(p)} tr={tr} />)}
        </div>
        <Pagination page={res.page} pages={res.pages} base="/" sp={sp} tr={tr} />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold">{t("howTitle")}</h2>
        <p className="text-center text-sm text-stone-500">{t("howSub")}</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {([["📝", t("how1t"), t("how1d")], ["🤝", t("how2t"), t("how2d")], ["🔍", t("how3t"), t("how3d")], ["💬", t("how4t"), t("how4d")]] as const).map(([i, ti, d]) => (
            <div key={ti} className="rounded-xl bg-white p-6 text-center ring-1 ring-rose-100">
              <div className="text-4xl">{i}</div>
              <h3 className="mt-3 font-semibold text-rose-800">{ti}</h3>
              <p className="mt-1 text-sm text-stone-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center text-2xl font-bold">{t("packagesTitle")}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pk.map((x) => (
              <div key={x.id} className="flex flex-col rounded-xl p-6 ring-1 ring-rose-200">
                <h3 className="text-lg font-semibold text-rose-800">{x.name}</h3>
                <p className="mt-2 flex-1 text-sm text-stone-600">{x.description}</p>
                <p className="mt-4 text-2xl font-bold">{Number(x.price_bdt) ? `৳${num(Number(x.price_bdt).toLocaleString("en-US"))}` : t("free")}</p>
                <p className="text-xs text-stone-500">{num(x.duration_days)} {t("days")}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 text-center"><Link href="/packages" className="font-medium text-rose-700 hover:underline">{t("seeAllPackages")}</Link></div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold">{t("aboutTitle")}</h2>
        <p className="mt-4 text-stone-600">{t("aboutShort")}</p>
        <Link href="/about" className="mt-4 inline-block font-medium text-rose-700 hover:underline">{t("readMore")}</Link>
      </section>
    </main>
  );
}
