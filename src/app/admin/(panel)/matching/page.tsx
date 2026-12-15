import Link from "next/link";
import { q, one, mediaCenterId } from "@/lib/db";
import { adminSaveRulesAction, adminRecomputeAction, adminRunBatchAction, adminOverrideAction, adminRollbackRulesAction } from "@/app/admin-actions";

const inp = "w-20 rounded border px-2 py-1 text-sm";
const FIELDS: [string, string][] = [
  ["quota", "Profiles per day"], ["release_hour", "Release hour (0-23, Dhaka)"], ["explore_pct", "Exploration %"], ["verified_boost", "Interview-verified boost %"],
  ["cooldown_days", "Skip cooldown (days)"], ["exposure_cap", "Max times one profile shown per week"], ["pause_after", "Pause after N unanswered"],
  ["w_pref", "Weight: preference fit"], ["w_behavior", "Weight: activity"], ["w_interview", "Weight: interview score"],
];

export default async function MatchingAdmin({ searchParams }: { searchParams: Promise<{ code?: string; pairs?: string; batch?: string; note?: string; err?: string }> }) {
  const sp = await searchParams;
  const mc = await mediaCenterId();
  const rules = await q<Record<string, string | number>>("select * from suggestion_rules where media_center_id=$1 order by case plan when 'free' then 1 when 'silver' then 2 else 3 end", [mc]);
  const stats = await one<{ pairs: string; today: string; computed: Date | null; acted: string; interested: string }>(
    `select (select count(*) from match_scores) pairs, (select count(*) from suggestions where batch_date = (now() at time zone 'Asia/Dhaka')::date) today,
            (select max(computed_at) from match_scores) computed,
            (select count(*) from suggestions where state <> 'new' and created_at > now() - interval '30 days') acted,
            (select count(*) from suggestions where state = 'interested' and created_at > now() - interval '30 days') interested`);
  const history = await q<{ id: number; plan: string; changed_at: Date; name: string | null }>("select h.id, h.plan, h.changed_at, u.name from suggestion_rules_history h left join users u on u.id=h.changed_by order by h.id desc limit 10");
  const code = sp.code?.toUpperCase();
  const target = code ? await one<{ id: number; code: string; plan: string; status: string }>("select id, code, plan, status from profiles where code=$1", [code]) : undefined;
  const top = target ? await q<{ code: string; mutual_score: number; p_ab: number; reason: string }>(
    "select c.code, ms.mutual_score, ms.p_ab, ms.reason from match_scores ms join profiles c on c.id=ms.profile_b where ms.profile_a=$1 order by ms.mutual_score desc limit 15", [target.id]) : [];
  const overrides = target ? await q<{ code: string; action: string }>("select c.code, o.action from suggestion_overrides o join profiles c on c.id=o.candidate_id where o.profile_id=$1", [target.id]) : [];
  const recent = target ? await q<{ code: string; batch_date: string; state: string; score: number; explore: boolean }>(
    "select c.code, to_char(s.batch_date,'YYYY-MM-DD') batch_date, s.state, s.score, s.explore from suggestions s join profiles c on c.id=s.candidate_id where s.profile_id=$1 order by s.id desc limit 20", [target.id]) : [];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Matching & suggestions</h1>
      {sp.pairs && <p className="rounded bg-emerald-50 p-2 text-sm">Recomputed {sp.pairs} scored pairs.</p>}
      {sp.batch && <p className="rounded bg-emerald-50 p-2 text-sm">Batch created {sp.batch} suggestions ({sp.note}).</p>}
      {sp.err && <p className="rounded bg-red-50 p-2 text-sm text-red-700">Profile not found.</p>}
      <section className="grid gap-3 sm:grid-cols-4">
        {[["Scored pairs", stats?.pairs], ["Suggestions today", stats?.today], ["Acted on (30d)", stats?.acted], ["Interested (30d)", stats?.interested]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-white p-3 shadow-sm"><p className="text-xs text-stone-500">{l}</p><p className="text-xl font-bold">{v}</p></div>
        ))}
      </section>
      <div className="flex flex-wrap gap-2">
        <form action={adminRecomputeAction}><button className="rounded bg-stone-800 px-3 py-1.5 text-sm text-white">Recompute scores now</button></form>
        <form action={adminRunBatchAction}><button className="rounded bg-rose-700 px-3 py-1.5 text-sm text-white">Release today&apos;s batch for all members</button></form>
        <span className="self-center text-xs text-stone-500">Last computed: {stats?.computed ? new Date(stats.computed).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) : "never"}. Runs automatically every night and after changes.</span>
      </div>

      <section className="overflow-x-auto rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Rules per plan</h2>
        <table className="text-sm">
          <thead><tr><th className="text-left">Setting</th>{rules.map((r) => <th key={r.plan} className="px-2 capitalize">{r.plan}</th>)}</tr></thead>
          <tbody>
            {FIELDS.map(([k, l]) => (
              <tr key={k} className="border-t"><td className="py-1 pr-4">{l}</td>{rules.map((r) => <td key={r.plan} className="px-2"><input form={`rules-${r.plan}`} name={k} type="number" defaultValue={r[k]} className={inp} /></td>)}</tr>
            ))}
            <tr className="border-t"><td className="py-1">Order</td>{rules.map((r) => (
              <td key={r.plan} className="px-2"><select form={`rules-${r.plan}`} name="order_mode" defaultValue={String(r.order_mode)} className="rounded border px-1 py-1 text-sm"><option value="best">Best match</option><option value="newest">Newest</option><option value="random">Random</option></select></td>
            ))}</tr>
            <tr><td />{rules.map((r) => (
              <td key={r.plan} className="px-2 pt-2"><form id={`rules-${r.plan}`} action={adminSaveRulesAction}><input type="hidden" name="plan" value={String(r.plan)} /><button className="rounded bg-rose-700 px-3 py-1 text-white">Save</button></form></td>
            ))}</tr>
          </tbody>
        </table>
        <p className="mt-2 text-xs text-stone-500">Protected traits (skin tone, ethnicity, disability) are never used for scoring. Mutual score = √(P(a→b) × P(b→a)).</p>
        {history.length > 0 && (
          <div className="mt-3 text-xs text-stone-600"><p className="font-semibold">Change history (restore a previous version):</p>
            <ul>{history.map((h) => (
              <li key={h.id} className="flex items-center gap-2">{h.plan} · changed by {h.name ?? "?"} · {new Date(h.changed_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}
                <form action={adminRollbackRulesAction}><input type="hidden" name="id" value={h.id} /><button className="text-rose-700 underline">restore version before this change</button></form></li>
            ))}</ul>
          </div>
        )}
      </section>

      <section className="rounded-lg bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Inspect a member</h2>
        <form className="flex gap-2"><input name="code" defaultValue={code} placeholder="Profile ID" className="rounded border px-2 py-1 text-sm" /><button className="rounded bg-stone-800 px-3 py-1 text-sm text-white">Look up</button></form>
        {target && (
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <p className="text-sm">{target.code} · plan {target.plan} · {target.status}</p>
              <form action={adminRunBatchAction} className="mt-1"><input type="hidden" name="code" value={target.code} /><button className="text-sm text-rose-700 underline">Release today&apos;s batch for this member</button></form>
              <h3 className="mt-3 text-sm font-semibold">Top mutual matches</h3>
              <table className="w-full text-sm"><tbody>
                {top.map((t) => (
                  <tr key={t.code} className="border-t"><td className="py-1"><Link href={`/profile/${t.code}`} className="underline">{t.code}</Link></td><td>{t.mutual_score.toFixed(2)}</td><td className="text-xs text-stone-500">{t.reason}</td>
                    <td className="whitespace-nowrap">{(["pin", "hide"] as const).map((a) => (
                      <form key={a} action={adminOverrideAction} className="inline"><input type="hidden" name="code" value={target.code} /><input type="hidden" name="candidate" value={t.code} /><input type="hidden" name="action" value={a} /><button className="ml-1 text-xs underline">{a}</button></form>
                    ))}</td></tr>
                ))}
              </tbody></table>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Pins / hides</h3>
              <form action={adminOverrideAction} className="my-1 flex gap-1"><input type="hidden" name="code" value={target.code} /><input name="candidate" placeholder="Candidate ID" className="rounded border px-2 py-1 text-sm" />
                <select name="action" className="rounded border text-sm"><option value="pin">Pin</option><option value="hide">Hide</option></select><button className="rounded bg-stone-800 px-2 text-sm text-white">Add</button></form>
              <ul className="text-sm">{overrides.map((o) => <li key={o.code}>{o.action}: {o.code} <form action={adminOverrideAction} className="inline"><input type="hidden" name="code" value={target.code} /><input type="hidden" name="candidate" value={o.code} /><input type="hidden" name="action" value="remove" /><button className="text-xs text-red-700 underline">remove</button></form></li>)}</ul>
              <h3 className="mt-3 text-sm font-semibold">Recent suggestions</h3>
              <ul className="text-sm">{recent.map((r, i) => <li key={i}>{r.batch_date} · {r.code} · {r.state} · {r.score.toFixed(2)}{r.explore && " · explore"}</li>)}</ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
