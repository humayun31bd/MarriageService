import Link from "next/link";
import { getSession, isStaff } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { DISTRICTS } from "@/lib/options.mjs";
import { districtSlug } from "@/lib/seo";

export async function SiteHeader() {
  const [s, { t, lang }] = await Promise.all([getSession(), getT()]);
  const nav: [string, string][] = [["/", t("navHome")], ["/search", t("navSearch")], ["/packages", t("navPackages")], ["/about", t("navAbout")], ["/contact", t("navContact")]];
  return (
    <header className="sticky top-0 z-30 border-b border-rose-100 bg-white/95 backdrop-blur">
      <div className="bg-rose-800 text-rose-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <span>{t("hotline")}: <a href="tel:+8801700000000" className="font-semibold">+880 1700-000000</a> · {t("hours")}</span>
          <span className="flex items-center gap-3">
            <span className="hidden sm:inline">{t("trustBar")}</span>
            <span className="flex overflow-hidden rounded ring-1 ring-rose-300">
              <a href="/api/lang?l=en" className={`px-2 py-0.5 ${lang === "en" ? "bg-white text-rose-800" : ""}`}>EN</a>
              <a href="/api/lang?l=bn" className={`px-2 py-0.5 ${lang === "bn" ? "bg-white text-rose-800" : ""}`}>বাংলা</a>
            </span>
          </span>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-700 text-lg font-bold text-white">♥</span>
          <span className="leading-tight">
            <span className="block text-lg font-bold text-rose-800">{t("brand")}</span>
            <span className="block text-xs text-stone-500">{lang === "bn" ? "ARGG Marriage Media" : "বিশ্বস্ত বিবাহ মিডিয়া"}</span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm font-medium">
          {nav.map(([h, l]) => (
            <Link key={h} href={h} className="rounded-md px-3 py-2 text-stone-700 hover:bg-rose-50 hover:text-rose-800">{l}</Link>
          ))}
          {s ? (
            <>
              <Link href={isStaff(s) ? "/admin" : "/dashboard"} className="rounded-md bg-rose-700 px-3 py-2 text-white hover:bg-rose-800">
                {isStaff(s) ? t("adminPanel") : t("myProfile")}
              </Link>
              <form action="/api/logout" method="post"><button className="rounded-md px-3 py-2 text-stone-600 hover:bg-stone-100">{t("logout")}</button></form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-3 py-2 text-rose-800 hover:bg-rose-50">{t("login")}</Link>
              <Link href="/register" className="rounded-md bg-rose-700 px-3 py-2 text-white hover:bg-rose-800">{t("registerFree")}</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

const TOP_DISTRICTS = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh", "Cumilla", "Gazipur", "Narayanganj", "Bogura"];

export async function SiteFooter() {
  const { t, opt } = await getT();
  return (
    <footer className="mt-auto bg-stone-900 text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h4 className="mb-2 font-semibold text-white">{t("brand")}</h4>
          <p className="text-sm">{t("footerAbout")}</p>
        </div>
        <div>
          <h4 className="mb-2 font-semibold text-white">{t("quickLinks")}</h4>
          <ul className="space-y-1 text-sm">
            <li><Link href="/search?lf=bride" className="hover:text-white">{t("searchBride")}</Link></li>
            <li><Link href="/search?lf=groom" className="hover:text-white">{t("searchGroom")}</Link></li>
            <li><Link href="/packages" className="hover:text-white">{t("packagesTitle")}</Link></li>
            <li><Link href="/about" className="hover:text-white">{t("navAbout")}</Link></li>
            <li><Link href="/contact" className="hover:text-white">{t("navContact")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-2 font-semibold text-white">{t("mmBrowse")}</h4>
          <ul className="grid grid-cols-2 gap-1 text-sm">
            {TOP_DISTRICTS.filter((d) => DISTRICTS.includes(d)).map((d) => (
              <li key={d}><Link href={`/marriage-media/${districtSlug(d)}`} className="hover:text-white">{opt(d)}</Link></li>
            ))}
            <li><Link href="/marriage-media" className="text-rose-300 hover:text-white">+ {t("viewAll")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-2 font-semibold text-white">{t("office")}</h4>
          <p className="text-sm">{t("officeAddr")}</p>
          <p className="text-sm">{t("hotline")}: +880 1700-000000</p>
          <p className="text-sm">{t("email")}: marriage@arggbd.com</p>
        </div>
      </div>
      <div className="border-t border-stone-800 py-4 text-center text-xs text-stone-500">© 2026 ARGG · marriage.arggbd.com · {t("rights")}</div>
    </footer>
  );
}
