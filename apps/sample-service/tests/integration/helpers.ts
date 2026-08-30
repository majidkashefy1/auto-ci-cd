/** Shared helpers for integration tests: a real pool, migrated schema, app instance. */

import request from 'supertest';
import type { Pool } from 'pg';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config';
import { createPool, migrate } from '../../src/db';
import { createLogger } from '../../src/logger';

const DEFAULT_URL = 'postgres://app:app@localhost:5432/appdb';

export interface IntegrationContext {
  pool: Pool;
  app: ReturnType<typeof createApp>;
}

export async function setupApp(): Promise<IntegrationContext> {
  const pool = createPool(process.env.DATABASE_URL ?? DEFAULT_URL);
  await migrate(pool);
  const config = loadConfig({ APP_ENV: 'test' });
  const app = createApp({
    config,
    db: pool,
    logger: createLogger('error'),
    enableDefaultMetrics: false,
  });
  return { pool, app };
}

export async function truncateItems(pool: Pool): Promise<void> {
  await pool.query('TRUNCATE items RESTART IDENTITY');
}

export { request };
