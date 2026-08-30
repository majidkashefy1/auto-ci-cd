'use strict';

/**
 * Jest globalSetup for the integration project: verifies Postgres is reachable
 * before any test runs and fails with actionable guidance when it is not.
 */
const { Pool } = require('pg');

const DEFAULT_URL = 'postgres://app:app@localhost:5432/appdb';

module.exports = async function globalSetup() {
  const connectionString = process.env.DATABASE_URL || DEFAULT_URL;
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 3000 });
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    throw new Error(
      [
        'Integration tests require a running Postgres instance.',
        '',
        'Start one with:',
        '  docker compose up -d postgres',
        '',
        `DATABASE_URL in use: ${connectionString}`,
        `Original error: ${err && err.message ? err.message : String(err)}`,
      ].join('\n'),
    );
  } finally {
    await pool.end().catch(() => {});
  }
  process.env.DATABASE_URL = connectionString;
};
