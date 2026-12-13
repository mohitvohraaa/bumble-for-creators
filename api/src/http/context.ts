/** Shared types and helpers for route handlers. */
import { getConnInfo } from '@hono/node-server/conninfo';
import type { Context } from 'hono';
import type { z } from 'zod';

import { ApiError } from './errors.ts';

/** Variables set by middleware; `userId`/`sessionId` exist only behind requireAuth. */
export type AppEnv = { Variables: { userId: string; sessionId: string } };

/** Parse a JSON body with a zod schema. Bad JSON and failed validation both become 400s. */
export async function readJson<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new ApiError(400, 'invalid_json', 'Body must be valid JSON');
  }
  return schema.parse(raw);
}

/** Caller's IP: from X-Forwarded-For only when we sit behind a trusted proxy. */
export function clientIp(c: Context, trustProxy: boolean): string | null {
  if (trustProxy) {
    const first = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
    if (first) return first;
  }
  try {
    return getConnInfo(c).remote.address ?? null;
  } catch {
    return null; // in-process test requests have no socket
  }
}
