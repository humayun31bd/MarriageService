import Link from "next/link";
import { getSession, isStaff } from "@/lib/auth";

const nav = [
  ["/", "Home"],
  ["/search", "Search"],
  ["/packages", "Packages"],
  ["/about", "About Us"],
  ["/contact", "Contact"],
];

export async function SiteHeader() {
  const s = await getSession();
  return (
    <header className="sticky top-0 z-30 border-b border-rose-100 bg-white/95 backdrop-blur">
      <div className="bg-rose-800 text-rose-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <span>Hotline: <a href="tel:+8801700000000" className="font-semibold">+880 1700-000000</a> · Sat to Thu, 10am to 8pm</span>
          <span>Every profile is interviewed · Contact details never public</span>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-700 text-lg font-bold text-white">♥</span>
          <span className="leading-tight">
            <span className="block text-lg font-bold text-rose-800">ARGG Marriage Media</span>
            <span className="block text-xs text-stone-500">বিশ্বস্ত বিবাহ মিডিয়া</span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-sm font-medium">
          {nav.map(([h, l]) => (
            <Link key={h} href={h} className="rounded-md px-3 py-2 text-stone-700 hover:bg-rose-50 hover:text-rose-800">{l}</Link>
          ))}
          {s ? (
            <>
              <Link href={isStaff(s) ? "/admin" : "/dashboard"} className="rounded-md bg-rose-700 px-3 py-2 text-white hover:bg-rose-800">
                {isStaff(s) ? "Admin Panel" : "My Profile"}
              </Link>
              <form action="/api/logout" method="post"><button className="rounded-md px-3 py-2 text-stone-600 hover:bg-stone-100">Logout</button></form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-3 py-2 text-rose-800 hover:bg-rose-50">Login</Link>
              <Link href="/register" className="rounded-md bg-rose-700 px-3 py-2 text-white hover:bg-rose-800">Register Free</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-stone-900 text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <h4 className="mb-2 font-semibold text-white">ARGG Marriage Media</h4>
          <p className="text-sm">A trusted marriage media for Bangladeshi families at home and abroad. Every bride and groom is interviewed by our staff before their profile goes live.</p>
        </div>
        <div>
          <h4 className="mb-2 font-semibold text-white">Quick links</h4>
          <ul className="space-y-1 text-sm">
            <li><Link href="/search?lf=bride" className="hover:text-white">Search Bride</Link></li>
            <li><Link href="/search?lf=groom" className="hover:text-white">Search Groom</Link></li>
            <li><Link href="/packages" className="hover:text-white">Membership Packages</Link></li>
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-2 font-semibold text-white">Office</h4>
          <p className="text-sm">ARGG Marriage Media, Dhaka, Bangladesh</p>
          <p className="text-sm">Phone: +880 1700-000000</p>
          <p className="text-sm">Email: marriage@arggbd.com</p>
        </div>
      </div>
      <div className="border-t border-stone-800 py-4 text-center text-xs text-stone-500">© 2026 ARGG · marriage.arggbd.com · All rights reserved</div>
    </footer>
  );
}
