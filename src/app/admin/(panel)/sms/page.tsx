import { q } from "@/lib/db";

export default async function SmsOutbox() {
  const rows = await q<{ id: string; created_at: Date; phone: string; body: string; status: string; provider_response: string | null }>(
    "select * from sms_outbox order by created_at desc limit 200");
  const provider = !!process.env.SMS_API_KEY;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">SMS outbox</h1>
      {!provider && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          No SMS gateway is configured yet, so messages are not delivered. Login and password-reset codes are kept here so staff can read them to members by phone.
          Set SMS_API_KEY and SMS_SENDER_ID (BulkSMSBD-compatible) on the server to send real SMS.
        </p>
      )}
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-stone-600"><tr><th className="p-2">When</th><th>Phone</th><th>Message</th><th>Status</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-stone-500">No messages.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone-100">
                <td className="whitespace-nowrap p-2">{new Date(r.created_at).toLocaleString()}</td>
                <td>{r.phone}</td><td>{r.body}</td>
                <td><span className={`rounded px-2 py-0.5 text-xs ${r.status === "sent" ? "bg-emerald-100 text-emerald-800" : r.status === "failed" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`} title={r.provider_response ?? ""}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
