/** Applies pending migrations from drizzle/. Run on deploy, before the new API starts. */
import { fileURLToPath } from 'node:url';

import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { createDb } from './client.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

const { db, pool } = createDb(url, 1);
await migrate(db, { migrationsFolder: fileURLToPath(new URL('../../drizzle', import.meta.url)) });
await pool.end();
console.log(JSON.stringify({ level: 'info', msg: 'migrations applied' }));
