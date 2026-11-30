import type { Metadata } from "next";
import { AdvancedSearch } from "@/components/SearchForms";
import { ProfileCard, Pagination } from "@/components/ProfileCard";
import { searchProfiles } from "@/lib/profiles";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Search Bride & Groom | ARGG Marriage Media" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [s, res] = await Promise.all([getSession(), searchProfiles(sp, { publicOnly: true })]);
  const lf = sp.lf === "bride" ? "Brides" : sp.lf === "groom" ? "Grooms" : "Profiles";
  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[280px_1fr]">
      <aside className="lg:sticky lg:top-28 lg:self-start"><AdvancedSearch sp={sp} /></aside>
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold">{lf}</h1>
          <p className="text-sm text-stone-500">{res.total.toLocaleString()} result{res.total === 1 ? "" : "s"} · page {res.page} of {res.pages}</p>
        </div>
        {res.rows.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center text-stone-500 ring-1 ring-rose-100">No profiles match your search. Try widening the age range or removing a filter.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {res.rows.map((p) => <ProfileCard key={p.id} p={p} showPhoto={!!s} />)}
          </div>
        )}
        <Pagination page={res.page} pages={res.pages} base="/search" sp={sp} />
      </section>
    </main>
  );
}
