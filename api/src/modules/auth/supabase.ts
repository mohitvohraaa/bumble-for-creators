/**
 * Google sign-in goes through Supabase Auth: the app signs in there, then
 * sends us the Supabase access token once and gets our own tokens back.
 * We verify that token offline against the project's public keys (JWKS);
 * jose caches the keys and refetches only for an unknown key id, so a
 * sign-in costs no network call in the normal case.
 */
import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose';

import { ApiError } from '../../http/errors.ts';

/** Reject tokens older than this, so a leaked token can't be swapped for a 60-day session much later. */
export const MAX_TOKEN_AGE_SEC = 10 * 60;

export type GoogleIdentity = { uid: string; email: string | null };

export type SupabaseVerifier = (token: string, now: number) => Promise<GoogleIdentity>;

export function supabaseIssuer(supabaseUrl: string) {
  return `${supabaseUrl.replace(/\/+$/, '')}/auth/v1`;
}

export function remoteJwks(supabaseUrl: string): JWTVerifyGetKey {
  return createRemoteJWKSet(new URL(`${supabaseIssuer(supabaseUrl)}/.well-known/jwks.json`), {
    timeoutDuration: 5000,
    cooldownDuration: 30_000,
  });
}

export function createSupabaseVerifier(supabaseUrl: string, keys: JWTVerifyGetKey): SupabaseVerifier {
  const issuer = supabaseIssuer(supabaseUrl);
  return async (token, now) => {
    let payload;
    try {
      ({ payload } = await jwtVerify(token, keys, {
        issuer,
        audience: 'authenticated',
        algorithms: ['ES256', 'RS256'],
        currentDate: new Date(now),
        maxTokenAge: MAX_TOKEN_AGE_SEC,
        requiredClaims: ['sub', 'iat', 'exp'],
      }));
    } catch (err) {
      if (err instanceof errors.JOSEError && !(err instanceof errors.JWKSTimeout)) {
        throw new ApiError(401, 'provider_token_invalid', 'Google sign-in failed; try again');
      }
      throw new ApiError(503, 'provider_unavailable', 'Google sign-in is unavailable; try again shortly');
    }

    const meta = payload.app_metadata as { providers?: unknown } | undefined;
    const providers = Array.isArray(meta?.providers) ? meta.providers : [];
    if (payload.is_anonymous === true || !providers.includes('google') || typeof payload.sub !== 'string') {
      throw new ApiError(401, 'provider_token_invalid', 'Google sign-in failed; try again');
    }
    const email = typeof payload.email === 'string' && payload.email ? payload.email.trim().toLowerCase() : null;
    return { uid: payload.sub, email };
  };
}
