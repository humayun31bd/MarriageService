// Apply db/migrations/*.sql in order, tracking in schema_migrations.
import pg from 'pg';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = process.argv[2] || path.resolve(import.meta.dirname, '..', 'db', 'migrations');
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query('create table if not exists schema_migrations (name text primary key, at timestamptz default now())');
const done = new Set((await c.query('select name from schema_migrations')).rows.map((r) => r.name));
for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  if (done.has(f)) continue;
  console.log('migrate', f);
  await c.query('begin');
  try {
    await c.query(readFileSync(path.join(dir, f), 'utf8'));
    await c.query('insert into schema_migrations(name) values ($1)', [f]);
    await c.query('commit');
  } catch (e) {
    await c.query('rollback');
    throw e;
  }
}
await c.end();
console.log('migrations ok');
