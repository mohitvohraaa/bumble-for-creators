/**
 * Google sign-in through Supabase Auth, without keeping a Supabase session.
 *
 * 1. Supabase gives us its Google login URL (PKCE: only this app instance
 *    holds the code verifier, so a stolen redirect is useless).
 * 2. The system browser shows Google; Supabase redirects back to the app.
 * 3. We swap the one-time code for a Supabase access token, then swap that
 *    at our API (POST /v1/auth/google) for our own tokens. From there the
 *    app only talks to our API; Supabase is out of the picture.
 *
 * Works in Expo Go (expo-web-browser is bundled). Redirect address:
 * - iOS: always velora://auth/callback. ASWebAuthenticationSession catches it
 *   itself, so it works in Expo Go too, with no IP or tunnel involved.
 * - Android: Expo Go must receive the link, so exp://<host>/--/auth/callback
 *   there (needs a hostname, i.e. `expo start --tunnel`: Supabase rejects raw
 *   IPs), velora://auth/callback in builds.
 * Both are allowed in the Supabase dashboard (exp://**, velora://**).
 */
import 'react-native-url-polyfill/auto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { ApiError } from './client';

// Web only (does nothing on phones): in the Google pop-up, hand the login back to the window that opened it.
WebBrowser.maybeCompleteAuthSession();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const googleSignInAvailable = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Kept in memory only: it holds the PKCE verifier for the few seconds a sign-in takes. */
function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new ApiError(0, 'provider_disabled', 'Google sign-in is not set up');
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { flowType: 'pkce', storage: memoryStorage(), persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

export class SignInCancelled extends Error {}

/**
 * Runs the browser part and returns a fresh Supabase access token.
 * Throws SignInCancelled if the person closes the browser.
 */
export async function googleSupabaseToken(): Promise<string> {
  const sb = supabase();
  const redirectTo = Platform.OS === 'ios' ? 'velora://auth/callback' : Linking.createURL('auth/callback');
  // Must match an entry in Supabase → Authentication → URL Configuration → Redirect URLs,
  // or Supabase silently falls back to the Site URL (e.g. localhost:3000).
  if (__DEV__) console.log('[google sign-in] redirectTo =', redirectTo);

  const { data, error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error || !data.url) throw new ApiError(0, 'provider_unavailable', error?.message ?? 'No login URL');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (__DEV__) console.log('[google sign-in] browser result =', result.type, result.type === 'success' ? result.url.split('?')[0] : '');
  if (result.type !== 'success') throw new SignInCancelled();

  const { queryParams } = Linking.parse(result.url);
  const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
  if (!code) {
    const reason = typeof queryParams?.error_description === 'string' ? queryParams.error_description : 'No code in redirect';
    throw new ApiError(401, 'provider_token_invalid', reason);
  }

  const exchanged = await sb.auth.exchangeCodeForSession(code);
  if (exchanged.error || !exchanged.data.session) {
    throw new ApiError(401, 'provider_token_invalid', exchanged.error?.message ?? 'Code exchange failed');
  }
  const token = exchanged.data.session.access_token;
  // Our API now owns the session. Drop Supabase's copy (local only: no network call).
  await sb.auth.signOut({ scope: 'local' }).catch(() => undefined);
  return token;
}
