import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { getT } from "@/lib/i18n-server";
import { DISTRICTS } from "@/lib/options.mjs";
import { districtSlug } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Marriage Media by District in Bangladesh | ARGG Marriage Media",
  description: "Browse verified brides and grooms in all 64 districts of Bangladesh: Dhaka, Chattogram, Sylhet, Rajshahi, Khulna and more.",
  alternates: { canonical: "/marriage-media" },
};

export default async function Districts() {
  const [{ t, opt, num }, counts] = await Promise.all([getT(), q<{ district: string; c: string }>("select district, count(*) c from profiles where status='verified' group by 1")]);
  const m = new Map(counts.map((r) => [r.district, Number(r.c)]));
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-rose-800">{t("mmBrowse")}</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {DISTRICTS.map((d) => (
          <Link key={d} href={`/marriage-media/${districtSlug(d)}`} className="flex items-center justify-between rounded-lg bg-white px-4 py-3 text-sm ring-1 ring-rose-100 hover:ring-rose-300">
            <span className="font-medium">{opt(d)}</span><span className="text-stone-500">{num(m.get(d) ?? 0)}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
