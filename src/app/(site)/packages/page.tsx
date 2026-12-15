import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { getT } from "@/lib/i18n-server";
import type { makeT } from "@/lib/i18n";

export const metadata: Metadata = { title: "Membership Packages | ARGG Marriage Media" };

type Pk = { id: number; name: string; description: string; price_bdt: string; duration_days: number; region: string };

function Grid({ items, tr }: { items: Pk[]; tr: ReturnType<typeof makeT> }) {
  const { t, num } = tr;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((x) => (
        <div key={x.id} className="flex flex-col rounded-xl bg-white p-6 ring-1 ring-rose-200">
          <h3 className="text-lg font-semibold text-rose-800">{x.name}</h3>
          <p className="mt-2 flex-1 text-sm text-stone-600">{x.description}</p>
          <p className="mt-4 text-2xl font-bold">{Number(x.price_bdt) ? `৳${num(Number(x.price_bdt).toLocaleString("en-US"))}` : t("free")}</p>
          <p className="text-xs text-stone-500">{t("duration")}: {num(x.duration_days)} {t("days")}</p>
          <Link href="/dashboard/plan" className="mt-4 rounded-md bg-rose-700 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-rose-800">{t("choose")}</Link>
        </div>
      ))}
    </div>
  );
}

export default async function Packages() {
  const [pk, tr] = await Promise.all([q<Pk>("select * from packages where active order by sort"), getT()]);
  const { t } = tr;
  return (
    <main className="mx-auto w-full max-w-7xl space-y-10 px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold">{t("packagesTitle")}</h1>
        <p className="mt-2 text-stone-600">{t("pkSub")}</p>
      </div>
      <section><h2 className="mb-4 text-xl font-semibold">{t("pkBd")}</h2><Grid items={pk.filter((x) => x.region === "bd")} tr={tr} /></section>
      <section><h2 className="mb-4 text-xl font-semibold">{t("pkAbroad")}</h2><Grid items={pk.filter((x) => x.region === "abroad")} tr={tr} /></section>
    </main>
  );
}
