import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';

import { normalizeIndianMobile } from '../src/modules/auth/phone.ts';
import { closeDb, resetDb, setup, TEST_NUMBER } from './helpers.ts';

after(closeDb);

describe('phone numbers', () => {
  test('accepts the ways people type them', () => {
    for (const s of ['9876543210', '98765 43210', '+91 98765-43210', '919876543210', '09876543210']) {
      assert.equal(normalizeIndianMobile(s), '+919876543210', s);
    }
  });
  test('rejects non-mobile and foreign numbers', () => {
    for (const s of ['1234567890', '98765', '+14155552671', 'abc']) assert.equal(normalizeIndianMobile(s), null, s);
  });
});

describe('OTP sign-in', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(async () => {
    await resetDb();
    t = setup();
  });

  test('request → verify → signed in, new user has no profile', async () => {
    const req = await t.call('POST', '/v1/auth/otp/request', { phone: '98765 43210' });
    assert.equal(req.status, 202);
    assert.equal(t.otpSender.sent.length, 1);

    const code = t.otpSender.lastCodeFor('+919876543210')!;
    const res = await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code, deviceName: 'Redmi 12' });
    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken && res.body.refreshToken);
    assert.equal(res.body.hasProfile, false);

    const me = await t.call('GET', '/v1/me', undefined, res.body.accessToken);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.phone, '+919876543210');
    assert.equal(me.body.profile, null);
  });

  test('signing in twice reuses the same account', async () => {
    const a = await t.signIn();
    t.clock.t += 31_000;
    const b = await t.signIn();
    assert.equal(a.userId, b.userId);
  });

  test('invalid phone is a 400', async () => {
    const res = await t.call('POST', '/v1/auth/otp/request', { phone: '12345' });
    assert.equal(res.status, 400);
  });

  test('resend cooldown is 30 seconds', async () => {
    await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    const again = await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    assert.equal(again.status, 429);
    assert.equal(again.body.error.details.retryAfterSec, 30);
    t.clock.t += 31_000;
    assert.equal((await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' })).status, 202);
  });

  test('at most 5 codes per phone per hour', async () => {
    for (let i = 0; i < 5; i++) {
      assert.equal((await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' })).status, 202);
      t.clock.t += 31_000;
    }
    assert.equal((await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' })).status, 429);
  });

  test('wrong codes count down, then the code locks', async () => {
    await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    const real = t.otpSender.lastCodeFor('+919876543210')!;
    const wrong = real === '000000' ? '111111' : '000000';
    for (let left = 4; left >= 0; left--) {
      const res = await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code: wrong });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.details.attemptsLeft, left);
    }
    const locked = await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code: real });
    assert.equal(locked.status, 429);
    assert.equal(locked.body.error.code, 'otp_locked');
  });

  test('codes expire after 5 minutes', async () => {
    await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    const code = t.otpSender.lastCodeFor('+919876543210')!;
    t.clock.t += 5 * 60_000 + 1;
    const res = await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code });
    assert.equal(res.body.error.code, 'otp_expired');
  });

  test('a code works only once', async () => {
    await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    const code = t.otpSender.lastCodeFor('+919876543210')!;
    assert.equal((await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code })).status, 200);
    assert.equal((await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code })).status, 400);
  });

  test('a new code cancels the old one', async () => {
    await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    const first = t.otpSender.lastCodeFor('+919876543210')!;
    t.clock.t += 31_000;
    await t.call('POST', '/v1/auth/otp/request', { phone: '9876543210' });
    const second = t.otpSender.lastCodeFor('+919876543210')!;
    if (first !== second) {
      assert.equal((await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code: first })).status, 400);
    }
    assert.equal((await t.call('POST', '/v1/auth/otp/verify', { phone: '9876543210', code: second })).status, 200);
  });

  test('test numbers accept 123456 and send nothing', async () => {
    await t.call('POST', '/v1/auth/otp/request', { phone: TEST_NUMBER });
    assert.equal(t.otpSender.sent.length, 0);
    const res = await t.call('POST', '/v1/auth/otp/verify', { phone: TEST_NUMBER, code: '123456' });
    assert.equal(res.status, 200);
  });
});

describe('sessions', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(async () => {
    await resetDb();
    t = setup();
  });

  test('refresh gives a new pair and the old refresh token stops working', async () => {
    const s = await t.signIn();
    const r1 = await t.call('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken });
    assert.equal(r1.status, 200);
    assert.notEqual(r1.body.refreshToken, s.refreshToken);
    const reused = await t.call('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken });
    assert.equal(reused.status, 401);
    assert.equal(reused.body.error.code, 'session_expired');
  });

  test('access tokens expire after 15 minutes', async () => {
    const s = await t.signIn();
    t.clock.t += 14 * 60_000;
    assert.equal((await t.call('GET', '/v1/me', undefined, s.accessToken)).status, 200);
    t.clock.t += 2 * 60_000;
    assert.equal((await t.call('GET', '/v1/me', undefined, s.accessToken)).status, 401);
  });

  test('logout revokes the session', async () => {
    const s = await t.signIn();
    assert.equal((await t.call('POST', '/v1/auth/logout', undefined, s.accessToken)).status, 204);
    assert.equal((await t.call('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken })).status, 401);
  });

  test('refresh tokens expire after 60 days', async () => {
    const s = await t.signIn();
    t.clock.t += 61 * 24 * 60 * 60_000;
    assert.equal((await t.call('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken })).status, 401);
  });

  test('no token or a junk token is a 401', async () => {
    assert.equal((await t.call('GET', '/v1/me')).status, 401);
    assert.equal((await t.call('GET', '/v1/me', undefined, 'junk')).status, 401);
  });
});
