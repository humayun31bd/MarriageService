import type { MetadataRoute } from "next";
import { q } from "@/lib/db";
import { DISTRICTS } from "@/lib/options.mjs";
import { districtSlug, SITE } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixed = ["", "/search", "/about", "/packages", "/contact", "/register", "/marriage-media"].map((p) => ({
    url: `${SITE}${p}`, lastModified: now, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.8,
  }));
  const districts = DISTRICTS.map((d) => ({ url: `${SITE}/marriage-media/${districtSlug(d)}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.7 }));
  const profiles = (await q<{ code: string; updated_at: Date }>("select code, updated_at from profiles where status='verified' and not is_demo order by updated_at desc limit 5000"))
    .map((p) => ({ url: `${SITE}/profile/${p.code}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.5 }));
  return [...fixed, ...districts, ...profiles];
}
