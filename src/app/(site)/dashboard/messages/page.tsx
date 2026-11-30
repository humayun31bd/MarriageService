import Link from "next/link";
import { q } from "@/lib/db";
import { loadMember, MemberNav } from "@/components/MemberNav";
import { Avatar } from "@/components/ProfileCard";

export const metadata = { title: "Messages | ARGG Marriage Media", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ blocked?: string }> }) {
  const p = await loadMember();
  const sp = await searchParams;
  const convs = await q<{ id: number; state: string; code: string; gender: string; photo_key: string | null; last: string | null; last_at: Date | null; unread: string }>(
    `select cv.id, cv.state, c.code, c.gender, c.photo_key,
            (select body from messages m where m.conversation_id = cv.id order by id desc limit 1) last,
            cv.last_message_at last_at,
            (select count(*) from messages m where m.conversation_id = cv.id and m.sender_profile <> $1 and m.read_at is null) unread
     from conversations cv join profiles c on c.id = case when cv.profile_a=$1 then cv.profile_b else cv.profile_a end
     where (cv.profile_a=$1 or cv.profile_b=$1) and cv.state <> 'closed'
     order by coalesce(cv.last_message_at, cv.created_at) desc`, [p.id]);
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <MemberNav p={p} active="/dashboard/messages" />
      <h1 className="text-2xl font-bold text-rose-800">Messages</h1>
      {sp.blocked && <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-700">Member blocked. They can no longer contact you or appear in your suggestions.</p>}
      {convs.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-stone-600 ring-1 ring-rose-100">Chats open when interest is mutual. Send interest from your <Link href="/dashboard/suggestions" className="text-rose-700 underline">suggestions</Link>.</p>}
      <div className="divide-y divide-rose-50 overflow-hidden rounded-xl bg-white ring-1 ring-rose-100">
        {convs.map((c) => (
          <Link key={c.id} href={`/dashboard/messages/${c.id}`} className="flex items-center gap-3 p-3 hover:bg-rose-50">
            <Avatar p={c} showPhoto className="h-12 w-12 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-rose-800">{c.code} {c.state === "frozen" && <span className="text-xs font-normal text-amber-700">(paused for review)</span>}</p>
              <p className="truncate text-sm text-stone-600">{c.last ?? "Say hello with a suggested message"}</p>
            </div>
            {Number(c.unread) > 0 && <span className="rounded-full bg-rose-600 px-2 text-xs text-white">{c.unread}</span>}
          </Link>
        ))}
      </div>
    </main>
  );
}
