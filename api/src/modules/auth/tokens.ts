/**
 * Two tokens:
 * - Access token: a signed JWT, valid 15 minutes. Checked with the secret
 *   alone, no database read, so every authenticated request stays fast.
 * - Refresh token: 32 random bytes, valid 60 days, replaced on every use.
 *   Only its SHA-256 is stored, so a database leak doesn't leak sessions.
 */
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';

export const ACCESS_TTL_SEC = 15 * 60;
export const REFRESH_TTL_MS = 60 * 24 * 60 * 60 * 1000;

export async function signAccessToken(secret: string, userId: string, sessionId: string, now = Date.now()) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt(Math.floor(now / 1000))
    .setExpirationTime(Math.floor(now / 1000) + ACCESS_TTL_SEC)
    .sign(new TextEncoder().encode(secret));
}

export async function verifyAccessToken(secret: string, token: string, now = Date.now()): Promise<{ userId: string; sessionId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ['HS256'], currentDate: new Date(now) });
    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null;
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
}

export function newRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function newOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

/** HMAC with a server secret: 6 digits are only a million options, so a plain hash could be reversed. */
export function hashOtp(secret: string, phoneE164: string, code: string): string {
  return createHmac('sha256', secret).update(`${phoneE164}:${code}`).digest('hex');
}

export function sameHash(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
