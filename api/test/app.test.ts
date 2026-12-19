import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { loadConfig } from '../src/config.ts';
import { closeDb, setup } from './helpers.ts';

const { app, call } = setup();
after(closeDb);

test('health check responds', async () => {
  const res = await app.request('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('unknown routes use the standard error shape', async () => {
  const res = await app.request('/v1/nope');
  assert.equal(res.status, 404);
  const body = (await res.json()) as { error: { code: string; requestId: string } };
  assert.equal(body.error.code, 'not_found');
  assert.ok(body.error.requestId);
  assert.ok(res.headers.get('x-request-id'));
});

test('oversized bodies are rejected', async () => {
  const res = await app.request('/v1/auth/otp/request', { method: 'POST', body: 'x'.repeat(70 * 1024), headers: { 'content-type': 'application/json' } });
  assert.equal(res.status, 413);
});

test('malformed JSON is a 400, not a 500', async () => {
  const res = await app.request('/v1/auth/otp/request', { method: 'POST', body: '{nope', headers: { 'content-type': 'application/json' } });
  assert.equal(res.status, 400);
  assert.equal(((await res.json()) as any).error.code, 'invalid_json');
});

test('unknown fields are rejected', async () => {
  const res = await call('POST', '/v1/auth/otp/request', { phone: '9876543210', admin: true });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'invalid_request');
});

test('an empty SUPABASE_URL, as in .env.example, turns Google sign-in off', () => {
  const secret = 'x'.repeat(32);
  const config = loadConfig({ DATABASE_URL: 'postgres://localhost/x', JWT_SECRET: secret, OTP_SECRET: secret, SUPABASE_URL: '' });
  assert.equal(config.SUPABASE_URL, undefined);
});
