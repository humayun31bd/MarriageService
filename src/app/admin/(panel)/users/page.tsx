import { q } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { adminCreateStaffAction, adminToggleUserAction } from "@/app/actions";

const inp = "rounded-md border border-stone-300 px-2 py-1.5 text-sm";

export default async function Users() {
  const s = await requireStaff();
  const canManage = s.role === "admin" || s.role === "super_admin";
  const rows = await q<{ id: number; name: string; email: string; phone: string | null; role: string; active: boolean; created_at: Date; code: string | null }>(
    "select u.*, p.code from users u left join profiles p on p.user_id = u.id order by (u.role='member'), u.created_at desc limit 300");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Users & staff</h1>
      {canManage && (
        <form action={adminCreateStaffAction} className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-3 ring-1 ring-stone-200">
          <span className="w-full text-sm font-semibold">Add or reset staff account</span>
          <input name="name" placeholder="Name" className={inp} />
          <input name="email" type="email" placeholder="Email" required className={inp} />
          <input name="password" type="password" placeholder="Password (min 8)" minLength={8} required className={inp} />
          <select name="role" className={inp}><option value="staff">Staff</option><option value="admin">Admin</option></select>
          <button className="rounded-md bg-stone-800 px-3 py-1.5 text-sm text-white">Save</button>
        </form>
      )}
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-stone-50 text-left text-stone-600"><tr><th className="p-2">Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Profile</th><th>Joined</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-stone-100">
                <td className="p-2 font-medium">{u.name}</td><td>{u.email}</td><td>{u.phone}</td>
                <td><span className="rounded bg-stone-100 px-2 py-0.5 text-xs">{u.role}</span></td>
                <td className="font-mono text-xs">{u.code}</td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
                <td>{u.active ? "Active" : <span className="text-red-600">Disabled</span>}</td>
                <td className="pr-2 text-right">{canManage && u.id !== s.uid && <form action={adminToggleUserAction}><input type="hidden" name="id" value={u.id} /><button className="text-xs underline">{u.active ? "Disable" : "Enable"}</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
