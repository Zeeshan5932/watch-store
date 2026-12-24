import { headers } from "next/headers";
import { query } from "./db";

export async function clientIp() {
  const h = await headers();
  // Netlify sets this itself; the other headers could be faked there.
  if (process.env.HOSTED_ON === "netlify") return h.get("x-nf-client-connection-ip") ?? "unknown";
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Counts one attempt. Returns false when there were too many in the time window. */
export async function allow(key: string, max: number, minutes: number) {
  const [row] = await query<{ hits: number }>(
    `insert into rate_limits as r (key, hits, reset_at) values ($1, 1, now() + $2::int * interval '1 minute')
     on conflict (key) do update set
       hits = case when r.reset_at < now() then 1 else r.hits + 1 end,
       reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
     returning hits`, [key, minutes]);
  if (Math.random() < 0.02) await query("delete from rate_limits where reset_at < now()");
  return row.hits <= max;
}
