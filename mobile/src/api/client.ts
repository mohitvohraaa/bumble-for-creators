/**
 * The one way the app talks to the Velora API.
 *
 * - Refresh token lives in the phone's secure storage (Keychain / Keystore);
 *   the 15-minute access token only in memory.
 * - When the access token is missing or rejected, the client refreshes once
 *   and retries. Parallel requests share one refresh (the server rotates
 *   refresh tokens, so two refreshes at once would sign the user out).
 * - Every request times out after 10 s, so a dead network never hangs a screen.
 *
 * No React here: screens use it through src/state/session.tsx and profile.tsx.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const REFRESH_KEY = 'velora.refresh.v1';
const TIMEOUT_MS = 10_000;

/**
 * Where the API is. Set EXPO_PUBLIC_API_URL for real deployments, and in
 * development when running `expo start --tunnel` (needed for Google sign-in
 * in Expo Go: Supabase won't redirect to an exp:// address with a raw IP).
 * Otherwise we reuse the laptop address Expo Go connected to, on the API's
 * port (phone and laptop must share Wi-Fi).
 */
export const API_URL = (() => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `http://${host}:8787`;
})();

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

// ---------- Token storage ----------

// Secure storage isn't available on web; the web preview falls back to AsyncStorage (dev only).
const store = {
  get: () => (Platform.OS === 'web' ? AsyncStorage.getItem(REFRESH_KEY) : SecureStore.getItemAsync(REFRESH_KEY)),
  set: (v: string) => (Platform.OS === 'web' ? AsyncStorage.setItem(REFRESH_KEY, v) : SecureStore.setItemAsync(REFRESH_KEY, v)),
  clear: () => (Platform.OS === 'web' ? AsyncStorage.removeItem(REFRESH_KEY) : SecureStore.deleteItemAsync(REFRESH_KEY)),
};

let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshing: Promise<void> | null = null;
const signedOutListeners = new Set<() => void>();

export type TokenPair = { accessToken: string; refreshToken: string; accessTokenExpiresIn: number };

/** Read the saved refresh token at launch. True when the user is signed in. */
export async function loadSession(): Promise<boolean> {
  refreshToken = await store.get().catch(() => null);
  return refreshToken !== null;
}

export async function setSession(pair: TokenPair): Promise<void> {
  accessToken = pair.accessToken;
  refreshToken = pair.refreshToken;
  await store.set(pair.refreshToken);
}

export async function clearSession(): Promise<void> {
  accessToken = null;
  refreshToken = null;
  await store.clear().catch(() => undefined);
}

/** Called when the server says the session is over (expired, revoked, account deleted). */
export function onSignedOut(listener: () => void): () => void {
  signedOutListeners.add(listener);
  return () => signedOutListeners.delete(listener);
}

async function endSession() {
  await clearSession();
  signedOutListeners.forEach((l) => l());
}

function refreshOnce(): Promise<void> {
  if (!refreshing) {
    refreshing = (async () => {
      if (!refreshToken) throw new ApiError(401, 'session_expired', 'Not signed in');
      const pair = await send<TokenPair>('POST', '/v1/auth/refresh', { refreshToken }, null);
      await setSession(pair);
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// ---------- Requests ----------

async function send<T>(method: string, path: string, body: unknown, token: string | null): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'network', 'Could not reach the server');
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return undefined as T;
  const json = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    const e = json?.error;
    throw new ApiError(res.status, e?.code ?? 'internal', e?.message ?? `HTTP ${res.status}`, e?.details);
  }
  return json as T;
}

/** A request that doesn't need sign-in (requesting and verifying codes). */
export function publicRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  return send<T>(method, path, body, null);
}

/** A signed-in request. Refreshes the access token when needed and retries once. */
export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  try {
    if (!accessToken) await refreshOnce();
    try {
      return await send<T>(method, path, body, accessToken);
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 401) throw err;
      await refreshOnce();
      return await send<T>(method, path, body, accessToken);
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) await endSession();
    throw err;
  }
}
