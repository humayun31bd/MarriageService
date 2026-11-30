import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { loadMember } from "@/components/MemberNav";
import { getConversationFor, freeTextUnlocked, isBlocked, TEMPLATES } from "@/lib/chat";
import { markReadAction, blockAction } from "@/app/member-actions";
import { Composer, LiveRefresh, ReportBox } from "@/components/Chat";
import { Avatar } from "@/components/ProfileCard";

export const metadata = { title: "Chat | ARGG Marriage Media", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const p = await loadMember();
  const conv = await getConversationFor(parseInt((await params).id) || 0, p.id);
  if (!conv) notFound();
  const otherId = conv.profile_a === p.id ? conv.profile_b : conv.profile_a;
  const other = (await one<{ id: number; code: string; gender: string; photo_key: string | null }>("select id, code, gender, photo_key from profiles where id=$1", [otherId]))!;
  await markReadAction(conv.id);
  const msgs = await q<{ id: number; sender_profile: number; body: string; masked: boolean; read_at: Date | null; sent_at: Date }>(
    "select id, sender_profile, body, masked, read_at, sent_at from messages where conversation_id=$1 order by id desc limit 200", [conv.id]);
  msgs.reverse();
  const [free, blocked] = await Promise.all([freeTextUnlocked(conv.id), isBlocked(p.id, otherId)]);
  const disabled = blocked ? "You cannot message this member." : conv.state === "frozen" ? "This chat is paused while our staff review a report." : conv.state === "closed" ? "This chat is closed." : undefined;
  const time = (d: Date) => new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-8">
      <LiveRefresh />
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-rose-100">
        <Link href="/dashboard/messages" className="text-sm text-rose-700">←</Link>
        <Avatar p={other} showPhoto className="h-10 w-10 rounded-full" />
        <Link href={`/profile/${other.code}`} className="font-semibold text-rose-800 hover:underline">{other.code}</Link>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
          <ReportBox profileId={other.id} conversationId={conv.id} />
          {!blocked && <form action={blockAction}><input type="hidden" name="profile_id" value={other.id} /><button className="text-stone-600 underline">Block</button></form>}
        </div>
      </div>
      <p className="rounded-md bg-sky-50 p-2 text-xs text-sky-900 ring-1 ring-sky-100">
        {conv.contact_released ? "Our office has released contact details for this match." : "For your safety, phone numbers, emails and links are hidden until our office releases contacts. Never send money to anyone."}
      </p>
      <div className="flex-1 space-y-2 rounded-xl bg-white p-4 ring-1 ring-rose-100">
        {msgs.length === 0 && <p className="text-center text-sm text-stone-500">You both said yes! Start with a suggested message below.</p>}
        {msgs.map((m) => {
          const mine = m.sender_profile === p.id;
          const office = m.body.startsWith("[Office]");
          return (
            <div key={m.id} className={`flex ${office ? "justify-center" : mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${office ? "bg-amber-50 text-amber-900" : mine ? "bg-rose-700 text-white" : "bg-stone-100 text-stone-800"}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-0.5 text-[10px] ${mine && !office ? "text-rose-100" : "text-stone-500"}`}>{time(m.sent_at)}{mine && !office && (m.read_at ? " · Seen" : " · Sent")}{m.masked && " · details hidden"}</p>
              </div>
            </div>
          );
        })}
      </div>
      <Composer conversationId={conv.id} templates={TEMPLATES} freeText={free} disabled={disabled} />
    </main>
  );
}
