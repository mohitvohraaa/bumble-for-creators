import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';
import { generateKeyPair } from 'jose';

import { closeDb, resetDb, setup, supabaseToken } from './helpers.ts';

after(closeDb);

describe('Google sign-in (Supabase token swap)', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(async () => {
    await resetDb();
    t = setup();
  });

  const google = (token: string, deviceName?: string) => t.call('POST', '/v1/auth/google', { supabaseAccessToken: token, deviceName });

  test('first sign-in creates a user with email and no phone; second finds the same user', async () => {
    const first = await google(await supabaseToken(t.clock.t, { email: 'Asha@Example.com' }), 'Pixel 8');
    assert.equal(first.status, 200);
    assert.equal(first.body.hasProfile, false);
    assert.ok(first.body.accessToken && first.body.refreshToken);

    const me = await t.call('GET', '/v1/me', undefined, first.body.accessToken);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.phone, null);
    assert.equal(me.body.user.email, 'asha@example.com');

    t.clock.t += 60_000;
    const second = await google(await supabaseToken(t.clock.t));
    assert.equal(second.status, 200);
    assert.equal(second.body.userId, first.body.userId);
  });

  test('our refresh and logout work for Google sessions', async () => {
    const res = await google(await supabaseToken(t.clock.t));
    const r = await t.call('POST', '/v1/auth/refresh', { refreshToken: res.body.refreshToken });
    assert.equal(r.status, 200);
    assert.equal((await t.call('POST', '/v1/auth/logout', undefined, r.body.accessToken)).status, 204);
  });

  test('parallel first sign-ins end up as one user', async () => {
    const token = await supabaseToken(t.clock.t);
    const [a, b] = await Promise.all([google(token), google(token)]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(a.body.userId, b.body.userId);
  });

  test('a phone account is never merged into a Google account', async () => {
    const phone = await t.signIn();
    const g = await google(await supabaseToken(t.clock.t));
    assert.notEqual(g.body.userId, phone.userId);
  });

  test('rejects forged, foreign, stale and non-Google tokens', async () => {
    const other = await generateKeyPair('ES256');
    const now = t.clock.t;
    const bad = [
      await supabaseToken(now, {}, other.privateKey),
      await supabaseToken(now, { iss: 'https://evil.supabase.co/auth/v1' }),
      await supabaseToken(now, { aud: 'anon' }),
      await supabaseToken(now, { iatSec: Math.floor(now / 1000) - 11 * 60 }),
      await supabaseToken(now, { providers: ['email'] }),
      await supabaseToken(now, { is_anonymous: true }),
      'not-a-jwt-not-a-jwt-not-a-jwt',
    ];
    for (const token of bad) {
      const res = await google(token);
      assert.equal(res.status, 401, token.slice(0, 30));
      assert.equal(res.body.error.code, 'provider_token_invalid');
    }
  });

  test('deleting the account removes the Google link; signing in again starts fresh', async () => {
    const first = await google(await supabaseToken(t.clock.t));
    assert.equal((await t.call('DELETE', '/v1/me', undefined, first.body.accessToken)).status, 204);
    const again = await google(await supabaseToken(t.clock.t));
    assert.equal(again.status, 200);
    assert.notEqual(again.body.userId, first.body.userId);
  });
});
