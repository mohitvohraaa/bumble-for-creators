import { Hono } from 'hono';
import { z } from 'zod';

import type { Db } from '../../db/client.ts';
import { requireAuth } from '../../http/auth.ts';
import { type AppEnv, readJson } from '../../http/context.ts';
import * as discover from './service.ts';

const TargetId = z.uuid();
const SwipeBody = z.strictObject({
  action: z.enum(['like', 'pass']),
  section: z.string().trim().min(1).max(80).optional(),
  note: z.string().trim().min(1).max(200).optional(),
});

type Deps = { db: Db; jwtSecret: string; now: () => number };

export function discoverRoutes(deps: Deps) {
  const r = new Hono<AppEnv>();
  r.use(requireAuth(deps.jwtSecret, deps.now));
  r.get('/', async (c) => c.json(await discover.getDiscover(deps.db, c.get('userId'))));
  return r;
}

export function swipeRoutes(deps: Deps) {
  const r = new Hono<AppEnv>();
  r.use(requireAuth(deps.jwtSecret, deps.now));

  r.put('/:targetId', async (c) => {
    const targetId = TargetId.parse(c.req.param('targetId'));
    const body = await readJson(c, SwipeBody);
    return c.json(await discover.swipe(deps.db, c.get('userId'), targetId, body, new Date(deps.now())));
  });

  r.delete('/:targetId', async (c) => {
    await discover.undoPass(deps.db, c.get('userId'), TargetId.parse(c.req.param('targetId')));
    return c.body(null, 204);
  });

  r.delete('/', async (c) => {
    await discover.undoPass(deps.db, c.get('userId'));
    return c.body(null, 204);
  });

  return r;
}
