import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireStaff();
  const c = await one<{ pending: string; inq: string; iv: string; ph: string; rep: string; pay: string }>(`select (select count(*) from profiles where status='pending') pending, (select count(*) from inquiries where not handled) inq,
    (select count(*) from interviews where status='booked' and scheduled_at < now() + interval '1 day') iv, (select count(*) from profile_photos where status='pending') ph,
    (select count(*) from reports where status='open') rep, (select count(*) from orders where status='pending' and method <> 'sslcommerz') pay`);
  const links: [string, string, string?][] = [
    ["/admin", "Dashboard"],
    ["/admin/profiles", "Profiles"],
    ["/admin/profiles?status=pending", "Pending review", c?.pending],
    ["/admin/profiles/new", "Add profile"],
    ["/admin/interviews", "Interviews", c?.iv],
    ["/admin/photos", "Photo approval", c?.ph],
    ["/admin/matching", "Matching rules"],
    ["/admin/reports", "Reports & chats", c?.rep],
    ["/admin/payments", "Payments", c?.pay],
    ["/admin/inquiries", "Inquiries", c?.inq],
    ["/admin/releases", "Contact releases"],
    ["/admin/packages", "Packages"],
    ["/admin/users", "Users & staff"],
    ["/admin/sms", "SMS outbox"],
    ["/admin/audit", "Audit log"],
  ];
  return (
    <div className="flex min-h-screen flex-1 bg-stone-100">
      <aside className="hidden w-60 shrink-0 bg-stone-900 text-stone-300 md:block">
        <div className="border-b border-stone-800 p-4">
          <Link href="/admin" className="font-bold text-white">♥ ARGG Marriage</Link>
          <p className="text-xs text-stone-500">Admin panel</p>
        </div>
        <nav className="space-y-0.5 p-2 text-sm">
          {links.map(([h, l, n]) => (
            <Link key={h} href={h} className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-stone-800 hover:text-white">
              {l}{n && Number(n) > 0 && <span className="rounded-full bg-rose-600 px-2 text-xs text-white">{n}</span>}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-5 py-3">
          <nav className="flex flex-wrap gap-2 text-sm md:hidden">{links.map(([h, l]) => <Link key={h} href={h} className="text-stone-700 underline">{l}</Link>)}</nav>
          <span className="text-sm text-stone-600">Signed in as <b>{s.name}</b> ({s.role})</span>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/" className="text-stone-600 hover:underline" target="_blank">View site ↗</Link>
            <form action="/api/logout" method="post"><button className="rounded-md bg-stone-800 px-3 py-1.5 text-white">Logout</button></form>
          </div>
        </header>
        <main className="flex-1 p-5">{children}</main>
      </div>
    </div>
  );
}
