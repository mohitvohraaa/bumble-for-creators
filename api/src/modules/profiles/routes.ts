import { Hono } from 'hono';
import { z } from 'zod';

import type { Db } from '../../db/client.ts';
import { requireAuth } from '../../http/auth.ts';
import { type AppEnv, readJson } from '../../http/context.ts';
import { addPhoto } from '../photos/service.ts';
import * as profiles from './service.ts';
import { PatchProfileBody, PutProfileBody } from './validation.ts';

export function meRoutes(deps: { db: Db; jwtSecret: string; now: () => number }) {
  const r = new Hono<AppEnv>();
  r.use(requireAuth(deps.jwtSecret, deps.now));

  r.get('/', async (c) => c.json(await profiles.getMe(deps.db, c.get('userId'))));

  r.put('/profile', async (c) => {
    const { adultConfirmed: _a, ...input } = await readJson(c, PutProfileBody);
    return c.json({ profile: await profiles.putProfile(deps.db, c.get('userId'), input, new Date(deps.now())) });
  });

  r.patch('/profile', async (c) => {
    const patch = await readJson(c, PatchProfileBody);
    return c.json({ profile: await profiles.patchProfile(deps.db, c.get('userId'), patch, new Date(deps.now())) });
  });

  r.post('/photos', async (c) => {
    const { jpeg } = await readJson(c, z.strictObject({ jpeg: z.base64().min(8) }));
    return c.json({ photo: await addPhoto(deps.db, c.get('userId'), Buffer.from(jpeg, 'base64')) }, 201);
  });

  r.delete('/', async (c) => {
    await profiles.deleteAccount(deps.db, c.get('userId'));
    return c.body(null, 204);
  });

  return r;
}
