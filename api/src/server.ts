/** Starts the HTTP server and shuts it down cleanly on deploys (SIGTERM). */
import { serve } from '@hono/node-server';

import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createDb } from './db/client.ts';
import { ConsoleOtpSender } from './modules/auth/otp-sender.ts';

const config = loadConfig();
const { db, pool } = createDb(config.DATABASE_URL, config.DB_POOL_MAX);
const app = createApp({ config, db, otpSender: new ConsoleOtpSender() });

const server = serve({ fetch: app.fetch, port: config.PORT }, (info) => {
  console.log(JSON.stringify({ level: 'info', msg: 'api listening', port: info.port, env: config.NODE_ENV }));
});

function shutdown(signal: string) {
  console.log(JSON.stringify({ level: 'info', msg: 'shutting down', signal }));
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
