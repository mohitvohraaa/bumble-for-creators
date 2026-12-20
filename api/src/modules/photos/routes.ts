import { Hono } from 'hono';
import { z } from 'zod';

import type { Db } from '../../db/client.ts';
import { getPhoto } from './service.ts';

/** GET /v1/photos/:id. No sign-in: image views can't send it. Uploading is POST /v1/me/photos. */
export function photoRoutes(deps: { db: Db }) {
  const r = new Hono();
  r.get('/:id', async (c) => {
    const bytes = await getPhoto(deps.db, z.uuid().parse(c.req.param('id')));
    return c.body(new Uint8Array(bytes), 200, {
      'content-type': 'image/jpeg',
      'cache-control': 'public, max-age=31536000, immutable',
    });
  });
  return r;
}
