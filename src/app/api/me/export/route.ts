import { getSession } from "@/lib/auth";
import { one, q, audit } from "@/lib/db";

export const dynamic = "force-dynamic";

// Data portability: everything stored about the signed-in member. Other members' personal data is excluded.
export async function GET() {
  const s = await getSession();
  if (!s || s.role !== "member") return new Response("Login required", { status: 401 });
  const user = await one("select id, name, email, phone, created_at from users where id=$1", [s.uid]);
  const profile = await one<{ id: number; code: string }>("select * from profiles where user_id=$1", [s.uid]);
  const pid = profile?.id ?? 0;
  const data = {
    exported_at: new Date().toISOString(),
    user, profile,
    preferences: await one("select * from preferences where profile_id=$1", [pid]),
    photos: await q("select id, status, is_main, created_at from profile_photos where profile_id=$1", [pid]),
    interviews: await q("select id, scheduled_at, mode, status, outcome, reject_reason, completed_at from interviews where profile_id=$1", [pid]),
    interests_sent: await q("select i.action, i.status, i.created_at, p.code to_profile from interests i join profiles p on p.id=i.to_profile where i.from_profile=$1", [pid]),
    interests_received: await q("select i.action, i.status, i.created_at, p.code from_profile from interests i join profiles p on p.id=i.from_profile where i.to_profile=$1 and i.action='interested'", [pid]),
    messages_sent: await q("select m.body, m.sent_at, m.conversation_id from messages m where m.sender_profile=$1 order by m.id", [pid]),
    orders: await q("select id, plan, amount_bdt, method, trx_id, status, created_at, paid_at from orders where user_id=$1", [s.uid]),
    blocks: await q("select p.code, b.created_at from blocks b join profiles p on p.id=b.blocked_profile where b.blocker_profile=$1", [pid]),
  };
  await audit(s.uid, "data_export", "profile", profile?.code ?? null);
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="my-data-${profile?.code ?? s.uid}.json"`, "Cache-Control": "no-store" },
  });
}
