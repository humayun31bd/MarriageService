import { DISTRICTS } from "./options.mjs";

export const districtSlug = (d: string) => d.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-");
export const districtFromSlug = (slug: string) => DISTRICTS.find((d) => districtSlug(d) === slug) ?? null;
export const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://marriage.arggbd.com";
