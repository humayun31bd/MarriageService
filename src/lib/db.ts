import "server-only";
import { Pool, type QueryResultRow } from "pg";

const g = globalThis as unknown as { _pool?: Pool };
export const pool = g._pool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
if (process.env.NODE_ENV !== "production") g._pool = pool;

export async function q<T extends QueryResultRow = QueryResultRow>(sql: string, params: unknown[] = []) {
  return (await pool.query<T>(sql, params)).rows;
}
export async function one<T extends QueryResultRow = QueryResultRow>(sql: string, params: unknown[] = []) {
  return (await pool.query<T>(sql, params)).rows[0] as T | undefined;
}

export async function audit(actorId: number | null, action: string, entity: string, entityId: string | number | null, detail?: unknown) {
  await pool.query("insert into audit_log(actor_id, action, entity, entity_id, detail) values ($1,$2,$3,$4,$5)", [
    actorId, action, entity, entityId == null ? null : String(entityId), detail == null ? null : JSON.stringify(detail),
  ]);
}

export async function mediaCenterId() {
  return (await one<{ id: number }>("select id from media_centers order by id limit 1"))!.id;
}
