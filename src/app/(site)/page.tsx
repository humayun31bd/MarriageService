import Link from "next/link";
import { QuickSearch } from "@/components/SearchForms";
import { ProfileCard, Pagination } from "@/components/ProfileCard";
import { searchProfiles } from "@/lib/profiles";
import { getSession } from "@/lib/auth";
import { q, one } from "@/lib/db";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [s, res, stats, pk] = await Promise.all([
    getSession(),
    searchProfiles(sp, { publicOnly: true, pageSize: 12 }),
    one<{ total: string; brides: string; grooms: string; districts: string }>(
      "select count(*) total, count(*) filter (where gender='female') brides, count(*) filter (where gender='male') grooms, count(distinct district) districts from profiles where status='verified'"),
    q<{ id: number; name: string; description: string; price_bdt: string; duration_days: number; region: string }>("select * from packages where active order by sort limit 4"),
  ]);
  const fmt = (n: string | undefined) => Number(n ?? 0).toLocaleString("en-US");
  return (
    <main>
      <section className="relative overflow-hidden bg-gradient-to-br from-rose-800 via-rose-700 to-pink-600 text-white">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(circle_at_20%_20%,white_2px,transparent_2px)] [background-size:28px_28px]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-14 text-center">
          <p className="text-sm uppercase tracking-widest text-rose-100">Trusted Bangladeshi Marriage Media</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">Find your life partner, verified by people</h1>
          <p className="mx-auto mt-4 max-w-2xl text-rose-100">
            {fmt(stats?.total)} verified profiles across {fmt(stats?.districts)} districts. Every bride and groom is interviewed by our staff. Register free today.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/register" className="rounded-md bg-white px-6 py-3 font-semibold text-rose-800 hover:bg-rose-50">Register Free</Link>
            <Link href="/search" className="rounded-md px-6 py-3 font-semibold ring-1 ring-white/70 hover:bg-white/10">Browse Profiles</Link>
          </div>
        </div>
      </section>

      <section className="relative mx-auto -mt-16 max-w-6xl px-4">
        <QuickSearch />
      </section>

      <section className="mx-auto grid max-w-5xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-4">
        {[["Verified profiles", stats?.total], ["Brides", stats?.brides], ["Grooms", stats?.grooms], ["Districts", stats?.districts]].map(([l, n]) => (
          <div key={l} className="rounded-xl bg-white p-4 text-center ring-1 ring-rose-100">
            <div className="text-2xl font-bold text-rose-700">{fmt(n)}</div>
            <div className="text-sm text-stone-500">{l}</div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-4">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-stone-800">Recent Profiles</h2>
            <p className="text-sm text-stone-500">Newly verified brides and grooms</p>
          </div>
          <div className="flex gap-2 text-sm">
            <Link href="/search?lf=bride" className="rounded-md bg-pink-100 px-3 py-1.5 font-medium text-pink-800">Brides</Link>
            <Link href="/search?lf=groom" className="rounded-md bg-sky-100 px-3 py-1.5 font-medium text-sky-800">Grooms</Link>
            <Link href="/search" className="rounded-md bg-rose-700 px-3 py-1.5 font-medium text-white">View all →</Link>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {res.rows.map((p) => <ProfileCard key={p.id} p={p} showPhoto={!!s} />)}
        </div>
        <Pagination page={res.page} pages={res.pages} base="/" sp={sp} />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold">How It Works</h2>
        <p className="text-center text-sm text-stone-500">Get started in four easy steps</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["📝", "Create your profile", "Register free and fill in your details and partner expectations."],
            ["🤝", "Interview", "A short interview by phone, video or at our office verifies your profile."],
            ["🔍", "Search your partner", "Search by age, religion, district, profession and more."],
            ["💬", "Start communication", "Our office connects both families once both sides agree."],
          ].map(([i, t, d]) => (
            <div key={t} className="rounded-xl bg-white p-6 text-center ring-1 ring-rose-100">
              <div className="text-4xl">{i}</div>
              <h3 className="mt-3 font-semibold text-rose-800">{t}</h3>
              <p className="mt-1 text-sm text-stone-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center text-2xl font-bold">Membership Packages</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pk.map((x) => (
              <div key={x.id} className="flex flex-col rounded-xl p-6 ring-1 ring-rose-200">
                <h3 className="text-lg font-semibold text-rose-800">{x.name}</h3>
                <p className="mt-2 flex-1 text-sm text-stone-600">{x.description}</p>
                <p className="mt-4 text-2xl font-bold">{Number(x.price_bdt) ? `৳${Number(x.price_bdt).toLocaleString()}` : "Free"}</p>
                <p className="text-xs text-stone-500">{x.duration_days} days</p>
              </div>
            ))}
          </div>
          <div className="mt-6 text-center"><Link href="/packages" className="font-medium text-rose-700 hover:underline">See all packages →</Link></div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold">About ARGG Marriage Media</h2>
        <p className="mt-4 text-stone-600">
          ARGG Marriage Media helps Bangladeshi families at home and abroad find suitable brides and grooms with dignity and privacy.
          Unlike open listing sites, every profile is interviewed by our staff, contact details are never public, and photos are only
          visible to signed-in members.
        </p>
        <Link href="/about" className="mt-4 inline-block font-medium text-rose-700 hover:underline">Read more about us →</Link>
      </section>
    </main>
  );
}
