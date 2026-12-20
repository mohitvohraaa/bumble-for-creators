/**
 * The HTTP app: middleware, routes and error handling, with no server
 * attached. Tests call `app.request()` directly, no port needed.
 *
 * Conventions every module follows (see api/README.md):
 * - All routes under /v1. JSON in and out, camelCase keys.
 * - Request bodies are validated with zod before any handler logic runs.
 * - Errors are thrown as ApiError and rendered in one shape here.
 */
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { requestId } from 'hono/request-id';
import { secureHeaders } from 'hono/secure-headers';
import type { JWTVerifyGetKey } from 'jose';
import { z } from 'zod';

import type { Config } from './config.ts';
import type { Db } from './db/client.ts';
import { ApiError } from './http/errors.ts';
import type { OtpSender } from './modules/auth/otp-sender.ts';
import { authRoutes } from './modules/auth/routes.ts';
import { createSupabaseVerifier, remoteJwks } from './modules/auth/supabase.ts';
import { discoverRoutes, swipeRoutes } from './modules/discover/routes.ts';
import { photoRoutes } from './modules/photos/routes.ts';
import { MAX_PHOTO_BYTES } from './modules/photos/service.ts';
import { meRoutes } from './modules/profiles/routes.ts';

export type AppDeps = {
  config: Config;
  db: Db;
  otpSender: OtpSender;
  now?: () => number;
  /** Supabase public keys. Defaults to the project's JWKS endpoint; tests pass local keys. */
  supabaseKeys?: JWTVerifyGetKey;
};

export function createApp(deps: AppDeps) {
  const now = deps.now ?? Date.now;
  const app = new Hono();

  app.use(requestId());
  // Browsers only: lets the Expo web preview call the API in development. Phones don't use CORS.
  if (deps.config.NODE_ENV !== 'production') app.use(cors());
  // cross-origin: photos are shown by the web preview, which runs on another port.
  app.use(secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }));
  // Everything is tiny except a photo, which travels as base64 (a third bigger than the picture).
  const limit = (maxSize: number) => bodyLimit({ maxSize, onError: (c) => c.json(errorBody('payload_too_large', 'Body too large', c.get('requestId')), 413) });
  const [small, photo] = [limit(64 * 1024), limit(Math.ceil(MAX_PHOTO_BYTES * 1.4))];
  app.use((c, next) => (c.req.path === '/v1/me/photos' ? photo : small)(c, next));

  app.get('/health', (c) => c.json({ ok: true }));

  const supabaseUrl = deps.config.SUPABASE_URL;
  const supabase = supabaseUrl ? createSupabaseVerifier(supabaseUrl, deps.supabaseKeys ?? remoteJwks(supabaseUrl)) : undefined;

  const v1 = new Hono();
  v1.route('/auth', authRoutes({ db: deps.db, config: deps.config, otpSender: deps.otpSender, now, supabase }));
  v1.route('/me', meRoutes({ db: deps.db, jwtSecret: deps.config.JWT_SECRET, now }));
  v1.route('/discover', discoverRoutes({ db: deps.db, jwtSecret: deps.config.JWT_SECRET, now }));
  v1.route('/swipes', swipeRoutes({ db: deps.db, jwtSecret: deps.config.JWT_SECRET, now }));
  v1.route('/photos', photoRoutes({ db: deps.db }));
  app.route('/v1', v1);

  app.notFound((c) => c.json(errorBody('not_found', 'Route not found', c.get('requestId')), 404));

  app.onError((err, c) => {
    const rid = c.get('requestId');
    if (err instanceof ApiError) {
      return c.json(errorBody(err.code, err.message, rid, err.details), err.status);
    }
    if (err instanceof z.ZodError) {
      return c.json(errorBody('invalid_request', 'Request failed validation', rid, z.flattenError(err)), 400);
    }
    // Drizzle puts query parameters (names, phone numbers) in its message, so log the database's own error instead.
    const safe = err instanceof DrizzleQueryError ? (err.cause ?? new Error('query failed')) : err;
    console.error(JSON.stringify({ level: 'error', requestId: rid, msg: safe.message, stack: safe.stack }));
    return c.json(errorBody('internal', 'Something went wrong', rid), 500);
  });

  return app;
}

function errorBody(code: string, message: string, requestId: string, details?: unknown) {
  return { error: { code, message, requestId, ...(details === undefined ? {} : { details }) } };
}
