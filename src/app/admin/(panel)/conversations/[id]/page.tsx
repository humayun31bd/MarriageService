import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one, audit } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { adminConversationAction } from "@/app/admin-actions";

export default async function ConversationAdmin({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireStaff();
  const id = parseInt((await params).id) || 0;
  const c = await one<{ id: number; state: string; contact_released: boolean; a: string; b: string; profile_a: number }>(
    "select c.*, pa.code a, pb.code b from conversations c join profiles pa on pa.id=c.profile_a join profiles pb on pb.id=c.profile_b where c.id=$1", [id]);
  if (!c) notFound();
  await audit(s.uid, "view_conversation", "conversation", id); // staff access to private chats is logged
  const msgs = await q<{ id: number; sender_profile: number; body: string; masked: boolean; sent_at: Date }>("select * from messages where conversation_id=$1 order by id", [id]);
  const btn = (action: string, label: string) => (
    <form action={adminConversationAction}><input type="hidden" name="id" value={id} /><input type="hidden" name="action" value={action} /><button className="rounded bg-stone-800 px-3 py-1 text-sm text-white">{label}</button></form>
  );
  return (
    <div className="space-y-4">
      <Link href="/admin/reports" className="text-sm underline">← Reports & chats</Link>
      <h1 className="text-2xl font-bold">Conversation {c.a} ↔ {c.b}</h1>
      <p className="text-sm">State: <b>{c.state}</b> · Contacts {c.contact_released ? "released" : "masked"}. Viewing is recorded in the audit log.</p>
      <div className="flex flex-wrap gap-2">
        {c.state !== "open" && btn("open", "Reopen")}
        {c.state === "open" && btn("frozen", "Freeze")}
        {c.state !== "closed" && btn("closed", "Close")}
        {!c.contact_released && btn("release", "Release contacts in chat")}
      </div>
      <div className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        {msgs.map((m) => (
          <div key={m.id} className="text-sm"><span className="text-xs text-stone-500">{new Date(m.sent_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} · <b>{m.sender_profile === c.profile_a ? c.a : c.b}</b>{m.masked && " · masked"}</span><p className="whitespace-pre-wrap">{m.body}</p></div>
        ))}
        {msgs.length === 0 && <p className="text-sm text-stone-500">No messages.</p>}
      </div>
    </div>
  );
}
