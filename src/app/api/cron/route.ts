import { recomputeMatches, runDailyBatches } from "@/lib/matching";
import { one, q } from "@/lib/db";
import { expirePlans } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * Internal scheduler tick (called every 15 minutes by src/instrumentation.ts, or by an external cron).
 * - Nightly (02:00-02:59 Dhaka, once per day): full re-score of all pairs.
 * - Every tick: release today's suggestion batch for members whose release hour has passed (idempotent).
 */
export async function POST(req: Request) {
  if (req.headers.get("x-cron-key") !== process.env.AUTH_SECRET) return new Response("forbidden", { status: 403 });
  const t = (await one<{ d: string; h: number }>("select to_char(now() at time zone 'Asia/Dhaka','YYYY-MM-DD') d, extract(hour from now() at time zone 'Asia/Dhaka')::int h"))!;
  const out: Record<string, unknown> = {};
  const last = await one<{ c: Date | null }>("select max(computed_at) c from match_scores");
  const stale = !last?.c || Date.now() - new Date(last.c).getTime() > 26 * 3600e3;
  if ((t.h === 2 && (!last?.c || Date.now() - new Date(last.c).getTime() > 3 * 3600e3)) || stale) {
    // advisory lock so two app instances never recompute together
    const got = await one<{ ok: boolean }>("select pg_try_advisory_lock(424242) ok");
    if (got?.ok) {
      try { out.pairs = await recomputeMatches(); } finally { await q("select pg_advisory_unlock(424242)"); }
    }
  }
  out.expired = await expirePlans();
  out.batch = await runDailyBatches();
  return Response.json(out);
}
