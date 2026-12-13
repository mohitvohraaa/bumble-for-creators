/**
 * Auth rules: request a code, verify it, refresh and end sessions.
 * Rate limits are counted from otp_challenges itself (indexed by phone and
 * by IP), so we need no Redis at pilot scale.
 */
import { and, count, desc, eq, gt, isNull, sql } from 'drizzle-orm';

import type { Config } from '../../config.ts';
import type { Db } from '../../db/client.ts';
import { authIdentities, otpChallenges, profiles, sessions, users } from '../../db/schema.ts';
import { ApiError, tooManyRequests } from '../../http/errors.ts';
import type { OtpSender } from './otp-sender.ts';
import { maskPhone } from './phone.ts';
import type { SupabaseVerifier } from './supabase.ts';
import {
  ACCESS_TTL_SEC,
  hashOtp,
  hashRefreshToken,
  newOtpCode,
  newRefreshToken,
  REFRESH_TTL_MS,
  sameHash,
  signAccessToken,
} from './tokens.ts';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
export const OTP_MAX_PER_PHONE_PER_HOUR = 5;
export const OTP_MAX_PER_IP_PER_HOUR = 20;
export const TEST_CODE = '123456';

const HOUR = 60 * 60 * 1000;

export type AuthDeps = {
  db: Db;
  config: Config;
  otpSender: OtpSender;
  now: () => number;
  /** Absent when SUPABASE_URL is unset: Google sign-in is off. */
  supabase?: SupabaseVerifier;
};

export type SignInResult = TokenPair & { userId: string; hasProfile: boolean };

export type TokenPair = { accessToken: string; accessTokenExpiresIn: number; refreshToken: string };

export async function requestOtp(deps: AuthDeps, phone: string, ip: string | null): Promise<{ resendAfterSec: number }> {
  const { db, config, otpSender } = deps;
  const now = deps.now();
  const hourAgo = new Date(now - HOUR);

  const [recent] = await db
    .select({ createdAt: otpChallenges.createdAt })
    .from(otpChallenges)
    .where(eq(otpChallenges.phoneE164, phone))
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);
  if (recent) {
    const wait = recent.createdAt.getTime() + OTP_RESEND_COOLDOWN_MS - now;
    if (wait > 0) throw tooManyRequests(Math.ceil(wait / 1000));
  }

  const [perPhone] = await db
    .select({ n: count() })
    .from(otpChallenges)
    .where(and(eq(otpChallenges.phoneE164, phone), gt(otpChallenges.createdAt, hourAgo)));
  if ((perPhone?.n ?? 0) >= OTP_MAX_PER_PHONE_PER_HOUR) throw tooManyRequests(3600);

  if (ip) {
    const [perIp] = await db
      .select({ n: count() })
      .from(otpChallenges)
      .where(and(eq(otpChallenges.ip, ip), gt(otpChallenges.createdAt, hourAgo)));
    if ((perIp?.n ?? 0) >= OTP_MAX_PER_IP_PER_HOUR) throw tooManyRequests(3600);
  }

  const isTestNumber = config.OTP_TEST_NUMBERS.includes(phone);
  const code = isTestNumber ? TEST_CODE : newOtpCode();

  await db.insert(otpChallenges).values({
    phoneE164: phone,
    codeHash: hashOtp(config.OTP_SECRET, phone, code),
    expiresAt: new Date(now + OTP_TTL_MS),
    createdAt: new Date(now),
    ip,
  });

  if (!isTestNumber) {
    try {
      await otpSender.send(phone, code);
    } catch (err) {
      console.error(JSON.stringify({ level: 'error', msg: 'otp send failed', phone: maskPhone(phone), err: String(err) }));
      throw new ApiError(502, 'otp_send_failed', 'Could not send the code');
    }
  }

  return { resendAfterSec: OTP_RESEND_COOLDOWN_MS / 1000 };
}

export async function verifyOtp(
  deps: AuthDeps,
  phone: string,
  code: string,
  deviceName: string | null,
): Promise<SignInResult> {
  const { db, config } = deps;
  const now = deps.now();

  // Only the newest code counts: requesting a new one cancels older ones.
  const [challenge] = await db
    .select()
    .from(otpChallenges)
    .where(eq(otpChallenges.phoneE164, phone))
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);

  if (!challenge || challenge.consumedAt || challenge.expiresAt.getTime() <= now) {
    throw new ApiError(400, 'otp_expired', 'No valid code; request a new one');
  }

  // Count the attempt first, atomically, so parallel guesses can't skip the limit.
  const [counted] = await db
    .update(otpChallenges)
    .set({ attempts: sql`${otpChallenges.attempts} + 1` })
    .where(and(eq(otpChallenges.id, challenge.id), sql`${otpChallenges.attempts} < ${OTP_MAX_ATTEMPTS}`))
    .returning({ attempts: otpChallenges.attempts });
  if (!counted) throw new ApiError(429, 'otp_locked', 'Too many wrong codes; request a new one');

  if (!sameHash(challenge.codeHash, hashOtp(config.OTP_SECRET, phone, code))) {
    throw new ApiError(400, 'otp_invalid', 'Wrong code', { attemptsLeft: OTP_MAX_ATTEMPTS - counted.attempts });
  }

  // Consume it exactly once, even if two correct requests race.
  const [consumed] = await db
    .update(otpChallenges)
    .set({ consumedAt: new Date(now) })
    .where(and(eq(otpChallenges.id, challenge.id), isNull(otpChallenges.consumedAt)))
    .returning({ id: otpChallenges.id });
  if (!consumed) throw new ApiError(400, 'otp_expired', 'Code already used');

  await db.insert(users).values({ phoneE164: phone }).onConflictDoNothing({ target: users.phoneE164 });
  const [user] = await db.select().from(users).where(eq(users.phoneE164, phone)).limit(1);
  if (!user) throw new Error('user upsert failed');
  if (user.status !== 'active') throw new ApiError(403, 'account_suspended', 'This account is suspended');

  return finishSignIn(deps, user.id, deviceName);
}

/**
 * Swap a Supabase access token (from Google sign-in) for our own tokens.
 * First sign-in creates the user; later ones find it by the Supabase user id.
 * Never matched by email: a phone account and a Google account stay separate.
 */
export async function signInWithGoogle(deps: AuthDeps, supabaseToken: string, deviceName: string | null): Promise<SignInResult> {
  if (!deps.supabase) throw new ApiError(503, 'provider_disabled', 'Google sign-in is not set up on this server');
  const identity = await deps.supabase(supabaseToken, deps.now());
  const userId = (await findGoogleUser(deps, identity.uid)) ?? (await createGoogleUser(deps, identity.uid, identity.email));

  const [user] = await deps.db.select({ status: users.status }).from(users).where(eq(users.id, userId)).limit(1);
  if (user?.status !== 'active') throw new ApiError(403, 'account_suspended', 'This account is suspended');
  return finishSignIn(deps, userId, deviceName);
}

async function findGoogleUser(deps: AuthDeps, uid: string): Promise<string | null> {
  const [row] = await deps.db
    .update(authIdentities)
    .set({ lastUsedAt: new Date(deps.now()) })
    .where(and(eq(authIdentities.provider, 'google'), eq(authIdentities.providerUid, uid)))
    .returning({ userId: authIdentities.userId });
  return row?.userId ?? null;
}

async function createGoogleUser(deps: AuthDeps, uid: string, email: string | null): Promise<string> {
  try {
    return await deps.db.transaction(async (tx) => {
      const [user] = await tx.insert(users).values({ email }).returning({ id: users.id });
      if (!user) throw new Error('user insert failed');
      await tx.insert(authIdentities).values({ userId: user.id, provider: 'google', providerUid: uid });
      return user.id;
    });
  } catch (err) {
    const constraint = pgConstraint(err);
    // Two first sign-ins raced: the other one created the user; use it.
    if (constraint === 'auth_identities_provider_uid_key') {
      const existing = await findGoogleUser(deps, uid);
      if (existing) return existing;
    }
    if (constraint === 'users_email_unique') {
      throw new ApiError(409, 'email_in_use', 'An account with this Google email already exists');
    }
    throw err;
  }
}

/** Postgres unique-violation constraint name, if that's what this error is. */
function pgConstraint(err: unknown): string | undefined {
  for (let e: any = err; e; e = e.cause) {
    if (e.code === '23505' && typeof e.constraint === 'string') return e.constraint;
  }
  return undefined;
}

async function finishSignIn(deps: AuthDeps, userId: string, deviceName: string | null): Promise<SignInResult> {
  const tokens = await startSession(deps, userId, deviceName);
  const [profile] = await deps.db.select({ userId: profiles.userId }).from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return { ...tokens, userId, hasProfile: Boolean(profile) };
}

async function startSession(deps: AuthDeps, userId: string, deviceName: string | null): Promise<TokenPair> {
  const now = deps.now();
  const refreshToken = newRefreshToken();
  const [session] = await deps.db
    .insert(sessions)
    .values({
      userId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      deviceName,
      createdAt: new Date(now),
      lastUsedAt: new Date(now),
      expiresAt: new Date(now + REFRESH_TTL_MS),
    })
    .returning({ id: sessions.id });
  if (!session) throw new Error('session insert failed');
  const accessToken = await signAccessToken(deps.config.JWT_SECRET, userId, session.id, now);
  return { accessToken, accessTokenExpiresIn: ACCESS_TTL_SEC, refreshToken };
}

/**
 * Swap a refresh token for a new pair. The old token stops working at once.
 * The app must refresh one request at a time: two parallel refreshes with
 * the same token means the second one fails and the user is signed out.
 */
export async function refresh(deps: AuthDeps, refreshToken: string): Promise<TokenPair> {
  const now = deps.now();
  const next = newRefreshToken();
  const [session] = await deps.db
    .update(sessions)
    .set({ refreshTokenHash: hashRefreshToken(next), lastUsedAt: new Date(now) })
    .where(
      and(
        eq(sessions.refreshTokenHash, hashRefreshToken(refreshToken)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date(now)),
      ),
    )
    .returning({ id: sessions.id, userId: sessions.userId });
  if (!session) throw new ApiError(401, 'session_expired', 'Sign in again');

  const [user] = await deps.db.select({ status: users.status }).from(users).where(eq(users.id, session.userId)).limit(1);
  if (user?.status !== 'active') throw new ApiError(401, 'session_expired', 'Sign in again');

  const accessToken = await signAccessToken(deps.config.JWT_SECRET, session.userId, session.id, now);
  return { accessToken, accessTokenExpiresIn: ACCESS_TTL_SEC, refreshToken: next };
}

export async function logout(deps: AuthDeps, sessionId: string): Promise<void> {
  await deps.db
    .update(sessions)
    .set({ revokedAt: new Date(deps.now()) })
    .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
}

/** Delete old OTP rows. Run daily (a job queue comes later; for now a cron or manual run). */
export async function purgeOldOtps(deps: Pick<AuthDeps, 'db' | 'now'>): Promise<number> {
  const rows = await deps.db
    .delete(otpChallenges)
    .where(sql`${otpChallenges.createdAt} < ${new Date(deps.now() - 24 * HOUR)}`)
    .returning({ id: otpChallenges.id });
  return rows.length;
}
