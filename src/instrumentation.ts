// Lightweight in-process scheduler: pings the internal cron endpoint every 15 minutes.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production" || process.env.DISABLE_CRON) return;
  const port = process.env.PORT || "3000";
  const tick = () =>
    fetch(`http://127.0.0.1:${port}/api/cron`, { method: "POST", headers: { "x-cron-key": process.env.AUTH_SECRET ?? "" } })
      .then((r) => r.text())
      .catch((e) => console.error("cron tick failed", e));
  setTimeout(tick, 60_000);
  setInterval(tick, 15 * 60_000);
}
