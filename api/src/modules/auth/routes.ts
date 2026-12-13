import { Hono } from 'hono';
import { z } from 'zod';

import { requireAuth } from '../../http/auth.ts';
import { type AppEnv, clientIp, readJson } from '../../http/context.ts';
import { normalizeIndianMobile } from './phone.ts';
import * as auth from './service.ts';

const Phone = z.string().max(20).transform((s, ctx) => {
  const e164 = normalizeIndianMobile(s);
  if (!e164) {
    ctx.addIssue({ code: 'custom', message: 'Enter a 10-digit Indian mobile number' });
    return z.NEVER;
  }
  return e164;
});

const RequestBody = z.strictObject({ phone: Phone });
const VerifyBody = z.strictObject({
  phone: Phone,
  code: z.string().regex(/^\d{6}$/),
  deviceName: z.string().trim().max(60).optional(),
});
const GoogleBody = z.strictObject({
  supabaseAccessToken: z.string().min(20).max(4096),
  deviceName: z.string().trim().max(60).optional(),
});
const RefreshBody = z.strictObject({ refreshToken: z.string().min(20).max(200) });

export function authRoutes(deps: auth.AuthDeps) {
  const r = new Hono<AppEnv>();

  r.post('/otp/request', async (c) => {
    const { phone } = await readJson(c, RequestBody);
    const result = await auth.requestOtp(deps, phone, clientIp(c, deps.config.TRUST_PROXY));
    return c.json(result, 202);
  });

  r.post('/otp/verify', async (c) => {
    const { phone, code, deviceName } = await readJson(c, VerifyBody);
    return c.json(await auth.verifyOtp(deps, phone, code, deviceName ?? null));
  });

  r.post('/google', async (c) => {
    const { supabaseAccessToken, deviceName } = await readJson(c, GoogleBody);
    return c.json(await auth.signInWithGoogle(deps, supabaseAccessToken, deviceName ?? null));
  });

  r.post('/refresh', async (c) => {
    const { refreshToken } = await readJson(c, RefreshBody);
    return c.json(await auth.refresh(deps, refreshToken));
  });

  r.post('/logout', requireAuth(deps.config.JWT_SECRET, deps.now), async (c) => {
    await auth.logout(deps, c.get('sessionId'));
    return c.body(null, 204);
  });

  return r;
}
