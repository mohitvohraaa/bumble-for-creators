/** requireAuth: checks the Bearer access token and sets userId / sessionId. No database read. */
import { createMiddleware } from 'hono/factory';

import { verifyAccessToken } from '../modules/auth/tokens.ts';
import type { AppEnv } from './context.ts';
import { unauthorized } from './errors.ts';

export function requireAuth(jwtSecret: string, now: () => number = Date.now) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const header = c.req.header('authorization');
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
    const claims = token ? await verifyAccessToken(jwtSecret, token, now()) : null;
    if (!claims) throw unauthorized();
    c.set('userId', claims.userId);
    c.set('sessionId', claims.sessionId);
    await next();
  });
}
