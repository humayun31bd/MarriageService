import Link from "next/link";
import { q, one } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { adminDeleteDemoAction } from "@/app/actions";

export default async function AdminHome() {
  const s = await requireStaff();
  const st = (await one<Record<string, string>>(`select
    count(*) total,
    count(*) filter (where status='verified') verified,
    count(*) filter (where status='pending') pending,
    count(*) filter (where gender='female') brides,
    count(*) filter (where gender='male') grooms,
    count(*) filter (where created_at > now() - interval '7 days') week,
    count(*) filter (where is_demo) demo
    from profiles`))!;
  const inq = (await one<{ c: string }>("select count(*) c from inquiries where not handled"))!.c;
  const members = (await one<{ c: string }>("select count(*) c from users where role='member'"))!.c;
  const recent = await q<{ id: number; code: string; full_name: string; gender: string; status: string; created_at: Date }>(
    "select id, code, full_name, gender, status, created_at from profiles where not is_demo order by created_at desc limit 8");
  const byDistrict = await q<{ district: string; c: string }>("select district, count(*) c from profiles where status='verified' and district is not null group by 1 order by 2 desc limit 8");
  const k = (await one<Record<string, string>>(`select
    (select count(*) from users where role='member' and created_at > now() - interval '30 days') signups,
    (select count(*) from interviews where status='completed' and completed_at > now() - interval '30 days') iv_done,
    (select count(*) from interviews where outcome='approved' and completed_at > now() - interval '30 days') iv_ok,
    (select count(*) from suggestions where created_at > now() - interval '30 days') sugg,
    (select count(*) from interests where action='interested' and created_at > now() - interval '30 days') int_sent,
    (select count(*) from interests where action='interested' and status='accepted' and responded_at > now() - interval '30 days') int_acc,
    (select count(*) from conversations where created_at > now() - interval '30 days') chats,
    (select count(*) from profiles where last_active_at > now() - interval '7 days' and user_id is not null) wau,
    (select coalesce(sum(amount_bdt),0) from orders where status='paid' and paid_at > now() - interval '30 days') revenue,
    (select count(*) from profiles where plan <> 'free') paid,
    (select count(*) from reports where created_at > now() - interval '30 days') reports,
    (select count(*) from profiles where status='matched') matched`))!;
  const pct = (a: string, b: string) => (Number(b) ? `${Math.round((Number(a) / Number(b)) * 100)}%` : "-");
  const kpis: [string, string, string?][] = [
    ["New members (30d)", k.signups], ["Weekly active members", k.wau], ["Interviews done (30d)", k.iv_done, `${pct(k.iv_ok, k.iv_done)} approved`],
    ["Suggestions sent (30d)", k.sugg], ["Interest sent (30d)", k.int_sent, `${pct(k.int_sent, k.sugg)} of suggestions`], ["Mutual interest (30d)", k.int_acc, `${pct(k.int_acc, k.int_sent)} acceptance`],
    ["New chats (30d)", k.chats], ["Revenue (30d)", `৳${Number(k.revenue).toLocaleString()}`, `${k.paid} paid members`], ["Reports (30d)", k.reports], ["Marked matched", k.matched],
  ];
  const cards: [string, string, string][] = [
    ["Total profiles", st.total, "/admin/profiles"],
    ["Verified (live)", st.verified, "/admin/profiles?status=verified"],
    ["Pending review", st.pending, "/admin/profiles?status=pending"],
    ["Brides / Grooms", `${st.brides} / ${st.grooms}`, "/admin/profiles"],
    ["New this week", st.week, "/admin/profiles?sort=new"],
    ["Open inquiries", inq, "/admin/inquiries"],
    ["Registered members", members, "/admin/users"],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-800">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([l, v, h]) => (
          <Link key={l} href={h} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200 hover:ring-rose-300">
            <div className="text-sm text-stone-500">{l}</div>
            <div className="mt-1 text-2xl font-bold text-stone-800">{Number(v).toLocaleString?.() !== "NaN" ? v : v}</div>
          </Link>
        ))}
      </div>
      <section className="rounded-xl bg-white p-4 ring-1 ring-stone-200">
        <h2 className="mb-3 font-semibold">Key metrics</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map(([l, v, sub]) => (
            <div key={l} className="rounded-lg bg-stone-50 p-3"><div className="text-xs text-stone-500">{l}</div><div className="text-xl font-bold">{v}</div>{sub && <div className="text-xs text-emerald-700">{sub}</div>}</div>
          ))}
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-white p-4 ring-1 ring-stone-200">
          <h2 className="mb-3 font-semibold">Latest real registrations</h2>
          {recent.length === 0 ? <p className="text-sm text-stone-500">No real registrations yet.</p> : (
            <table className="w-full text-sm">
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id} className="border-t border-stone-100">
                    <td className="py-1.5"><Link href={`/admin/profiles/${r.id}`} className="text-rose-700 hover:underline">{r.full_name}</Link></td>
                    <td className="capitalize">{r.gender}</td>
                    <td><span className="rounded bg-stone-100 px-2 py-0.5 text-xs">{r.status}</span></td>
                    <td className="text-right text-stone-500">{new Date(r.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="rounded-xl bg-white p-4 ring-1 ring-stone-200">
          <h2 className="mb-3 font-semibold">Top districts (verified)</h2>
          {byDistrict.map((d) => (
            <div key={d.district} className="mb-1.5 flex items-center gap-2 text-sm">
              <span className="w-28 truncate">{d.district}</span>
              <span className="h-3 rounded bg-rose-400" style={{ width: `${(Number(d.c) / Number(byDistrict[0].c)) * 70}%` }} />
              <span className="text-stone-500">{d.c}</span>
            </div>
          ))}
        </section>
      </div>
      {Number(st.demo) > 0 && (s.role === "admin" || s.role === "super_admin") && (
        <section className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <h2 className="font-semibold text-amber-900">Sample data</h2>
          <p className="text-sm text-amber-900">{st.demo} demo profiles are shown on the website with a &quot;preview&quot; banner. Delete them once real members are onboarded.</p>
          <form action={adminDeleteDemoAction} className="mt-2"><button className="rounded-md bg-amber-700 px-3 py-1.5 text-sm text-white">Delete all demo profiles</button></form>
        </section>
      )}
    </div>
  );
}
