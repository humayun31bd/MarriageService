import Link from "next/link";
import { heightLabel, type ProfileRow } from "@/lib/profiles";
import type { makeT } from "@/lib/i18n";

type T = ReturnType<typeof makeT>;

export function Avatar({ p, showPhoto, className = "" }: { p: { gender: string; photo_key: string | null; code: string }; showPhoto: boolean; className?: string }) {
  if (showPhoto && p.photo_key) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/photos/${p.code}`} alt="Profile photo" className={`object-cover ${className}`} />;
  }
  const female = p.gender === "female";
  return (
    <div className={`flex items-center justify-center ${female ? "bg-pink-100 text-pink-400" : "bg-sky-100 text-sky-400"} ${className}`}>
      <svg viewBox="0 0 64 64" className="h-2/3 w-2/3" fill="currentColor" aria-hidden>
        <circle cx="32" cy="22" r="12" />
        {female ? <path d="M12 60c0-14 9-22 20-22s20 8 20 22z M20 22c0-10 5-16 12-16s12 6 12 16c0 6-2 12-4 14H24c-2-2-4-8-4-14z" /> : <path d="M10 60c0-14 10-22 22-22s22 8 22 22z" />}
      </svg>
    </div>
  );
}

export function ProfileCard({ p, showPhoto, tr }: { p: ProfileRow; showPhoto: boolean; tr: T }) {
  const { t, opt, num } = tr;
  const rows: [string, string][] = [
    [t("profession"), opt(p.profession)],
    [t("district"), opt(p.district)],
    [t("country"), opt(p.country)],
    [t("height"), num(heightLabel(p.height_cm))],
    [t("marital"), opt(p.marital_status)],
    [t("religion"), opt(p.religion)],
  ];
  return (
    <Link href={`/profile/${p.code}`} className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-rose-100 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <Avatar p={p} showPhoto={showPhoto} className="aspect-[4/3] w-full" />
        <span className="absolute left-2 top-2 rounded-full bg-rose-700 px-2 py-0.5 text-xs font-semibold text-white">{num(p.age)} {t("yrs")}</span>
        {p.status === "verified" && <span className="absolute right-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">{t("verified")}</span>}
        {p.is_demo && <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">Sample · AI photo</span>}
        {p.featured && <span className="absolute bottom-2 left-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950">{t("featured")}</span>}
      </div>
      <div className="flex-1 p-4">
        <h3 className="font-semibold text-rose-800 group-hover:underline">{t("id")}: {p.code}</h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents"><dt className="text-stone-500">{k}</dt><dd className="truncate text-stone-800">{v}</dd></div>
          ))}
        </dl>
      </div>
      <div className="border-t border-rose-50 px-4 py-2 text-center text-sm font-medium text-rose-700">{t("viewProfile")}</div>
    </Link>
  );
}

export function Pagination({ page, pages, base, sp, tr }: { page: number; pages: number; base: string; sp: Record<string, string | string[] | undefined>; tr?: T }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== "page" && typeof v === "string" && v) u.set(k, v);
    if (n > 1) u.set("page", String(n));
    const s = u.toString();
    return s ? `${base}?${s}` : base;
  };
  const num = tr?.num ?? String;
  const nums = new Set([1, 2, page - 1, page, page + 1, pages - 1, pages].filter((n) => n >= 1 && n <= pages));
  const list = [...nums].sort((a, b) => a - b);
  const cls = "min-w-9 rounded-md px-3 py-1.5 text-sm ring-1 ring-rose-200";
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-1">
      {page > 1 && <Link href={href(page - 1)} className={`${cls} bg-white`}>{tr ? tr.t("prev") : "‹ Prev"}</Link>}
      {list.map((n, i) => (
        <span key={n} className="flex gap-1">
          {i > 0 && n - list[i - 1] > 1 && <span className="px-1 py-1.5 text-stone-400">…</span>}
          <Link href={href(n)} className={`${cls} ${n === page ? "bg-rose-700 text-white ring-rose-700" : "bg-white"}`}>{num(n)}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} className={`${cls} bg-white`}>{tr ? tr.t("next") : "Next ›"}</Link>}
    </nav>
  );
}
