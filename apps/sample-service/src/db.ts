/** Postgres access: pool creation, health check and schema migrations. */

import { Pool, type PoolConfig, type QueryResult, type QueryResultRow } from 'pg';

/** Minimal DB interface so repositories can be unit-tested with a stub. */
export interface Db {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
}

export function createPool(databaseUrl: string): Pool {
  const poolConfig: PoolConfig = {
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  };
  return new Pool(poolConfig);
}

/** Ping the database with a timeout; used by /readyz. */
export async function checkDb(db: Db, timeoutMs = 1000): Promise<boolean> {
  const timeout = new Promise<null>((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();
  });
  const probe = db
    .query('SELECT 1 AS ok')
    .then(() => true)
    .catch(() => false);
  const result = await Promise.race([probe, timeout]);
  return result === true;
}

const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS items (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   );`,
];

/** Idempotent migration runner (safe to call on every boot). */
export async function migrate(db: Db): Promise<void> {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL UNIQUE,
     applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`);
  for (const [index, sql] of MIGRATIONS.entries()) {
    const name = `00${index + 1}_migration`;
    const applied = await db.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
    if (applied.rowCount && applied.rowCount > 0) continue;
    await db.query(sql);
    await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
  }
}
