import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMember, isStaff } from "@/lib/auth";
import { one } from "@/lib/db";
import { unreadCount, pendingInterestCount, touchActive } from "@/lib/chat";

export type MemberProfile = { id: number; code: string; status: string; gender: string; full_name: string; plan: string; photo_visibility: string; reject_reason: string | null; user_id: number };

/** Loads the signed-in member's profile (or redirects) and marks them active. */
export async function loadMember() {
  const s = await requireMember();
  if (isStaff(s)) redirect("/admin");
  const p = await one<MemberProfile>("select id, code, status, gender, full_name, plan, photo_visibility, reject_reason, user_id from profiles where user_id=$1", [s.uid]);
  if (!p) redirect("/dashboard");
  await touchActive(p.id);
  return p;
}

export async function MemberNav({ p, active }: { p: { id: number }; active: string }) {
  const [unread, pending] = await Promise.all([unreadCount(p.id), pendingInterestCount(p.id)]);
  const links: [string, string, number?][] = [
    ["/dashboard", "My profile"],
    ["/dashboard/photos", "Photos"],
    ["/dashboard/interview", "Interview"],
    ["/dashboard/preferences", "Preferences"],
    ["/dashboard/suggestions", "Suggestions"],
    ["/dashboard/interests", "Interests", pending],
    ["/dashboard/messages", "Messages", unread],
    ["/dashboard/plan", "Plan & account"],
  ];
  return (
    <nav className="flex flex-wrap gap-1 rounded-xl bg-white p-1.5 text-sm ring-1 ring-rose-100">
      {links.map(([h, l, n]) => (
        <Link key={h} href={h} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${active === h ? "bg-rose-700 text-white" : "text-stone-700 hover:bg-rose-50"}`}>
          {l}{!!n && <span className={`rounded-full px-1.5 text-xs ${active === h ? "bg-white text-rose-700" : "bg-rose-600 text-white"}`}>{n}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function VerifiedBadge({ small }: { small?: boolean }) {
  return <span className={`inline-flex items-center gap-1 rounded-full bg-emerald-100 font-semibold text-emerald-800 ${small ? "px-2 text-[10px]" : "px-3 py-0.5 text-xs"}`}>✓ Interview verified</span>;
}
