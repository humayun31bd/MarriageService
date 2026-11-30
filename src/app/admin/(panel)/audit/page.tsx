import { q } from "@/lib/db";

export default async function Audit() {
  const rows = await q<{ id: string; at: Date; name: string | null; action: string; entity: string; entity_id: string | null; detail: unknown }>(
    "select a.*, u.name from audit_log a left join users u on u.id = a.actor_id order by a.at desc limit 200");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Audit log</h1>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-stone-600"><tr><th className="p-2">When</th><th>Who</th><th>Action</th><th>Entity</th><th>Detail</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-stone-100">
                <td className="whitespace-nowrap p-2">{new Date(r.at).toLocaleString()}</td>
                <td>{r.name ?? "-"}</td><td>{r.action}</td><td>{r.entity} {r.entity_id}</td>
                <td className="font-mono text-xs text-stone-500">{r.detail ? JSON.stringify(r.detail) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
