/** Test harness: the real app on the velora_test database, with a fake clock and in-memory OTP sender. */
import { sql } from 'drizzle-orm';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { createDb } from '../src/db/client.ts';
import { MemoryOtpSender } from '../src/modules/auth/otp-sender.ts';

export const TEST_NUMBER = '+919999900001';

const config = loadConfig({
  NODE_ENV: 'test',
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://localhost:5432/velora_test',
  JWT_SECRET: 'test-jwt-secret-test-jwt-secret-0000',
  OTP_SECRET: 'test-otp-secret-test-otp-secret-0000',
  OTP_TEST_NUMBERS: TEST_NUMBER,
  SUPABASE_URL: 'https://testproj.supabase.co',
});

/** Stand-in for the Supabase project's signing key. */
const supabaseKey = await generateKeyPair('ES256');
const supabaseKeys = createLocalJWKSet({ keys: [{ ...(await exportJWK(supabaseKey.publicKey)), kid: 'test-key', alg: 'ES256' }] });

type FakeClaims = { sub?: string; email?: string; providers?: string[]; iss?: string; aud?: string; iatSec?: number; is_anonymous?: boolean };

/** A token shaped like a Supabase Auth access token after Google sign-in. */
export async function supabaseToken(nowMs: number, c: FakeClaims = {}, key = supabaseKey.privateKey) {
  const iat = c.iatSec ?? Math.floor(nowMs / 1000);
  return new SignJWT({
    email: c.email ?? 'asha@example.com',
    role: 'authenticated',
    app_metadata: { provider: 'google', providers: c.providers ?? ['google'] },
    is_anonymous: c.is_anonymous ?? false,
  })
    .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
    .setSubject(c.sub ?? '6f1c2d3e-0000-4000-8000-000000000001')
    .setIssuer(c.iss ?? 'https://testproj.supabase.co/auth/v1')
    .setAudience(c.aud ?? 'authenticated')
    .setIssuedAt(iat)
    .setExpirationTime(iat + 3600)
    .sign(key);
}

const { db, pool } = createDb(config.DATABASE_URL, 2);

export function setup() {
  const clock = { t: Date.parse('2026-12-12T10:00:00Z') };
  const otpSender = new MemoryOtpSender();
  const app = createApp({ config, db, otpSender, now: () => clock.t, supabaseKeys });

  async function call(method: string, path: string, body?: unknown, token?: string) {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, body: (text ? JSON.parse(text) : null) as any };
  }

  /** Full sign-in: request a code, read it from the fake sender, verify. */
  async function signIn(phone = '9876543210') {
    await call('POST', '/v1/auth/otp/request', { phone });
    const e164 = `+91${phone}`;
    const code = otpSender.lastCodeFor(e164)!;
    const res = await call('POST', '/v1/auth/otp/verify', { phone, code });
    return res.body as { accessToken: string; refreshToken: string; userId: string; hasProfile: boolean };
  }

  return { app, clock, otpSender, call, signIn, db };
}

export async function resetDb() {
  await db.execute(sql`truncate users, auth_identities, otp_challenges, sessions, profiles cascade`);
}

export async function closeDb() {
  await pool.end();
}
