/**
 * Database connection pool. One pool per process; size it so that
 * (pool max × API instances) stays under Postgres max_connections (100 by default).
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import * as schema from './schema.ts';

export function createDb(url: string, max = 10) {
  const pool = new pg.Pool({
    connectionString: url,
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    // Kill runaway queries instead of letting them pile up and stall everyone.
    statement_timeout: 5_000,
  });
  return { db: drizzle(pool, { schema }), pool };
}

export type Db = ReturnType<typeof createDb>['db'];
