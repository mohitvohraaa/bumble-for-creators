/**
 * Session: are you signed in? Wraps the API client's token handling for screens.
 * Signing in = phone number → 6-digit code, or Google (see src/api/google.ts). The server decides whether the
 * account is new; the profile provider then decides onboarding vs. tabs.
 */
import * as Device from 'expo-device';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { googleSupabaseToken } from '@/api/google';
import { API_URL, clearSession, loadSession, onSignedOut, publicRequest, request, setSession, type TokenPair } from '@/api/client';

type Status = 'loading' | 'signedOut' | 'signedIn';

type SessionState = {
  status: Status;
  /** Ask the server to send a code. Resolves with seconds until a resend is allowed. */
  requestCode: (phone: string) => Promise<number>;
  verifyCode: (phone: string, code: string) => Promise<void>;
  /** Opens Google in the browser. Throws SignInCancelled if the person backs out. */
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    loadSession().then((signedIn) => setStatus(signedIn ? 'signedIn' : 'signedOut'));
    return onSignedOut(() => setStatus('signedOut'));
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      status,
      requestCode: async (phone) => {
        const res = await publicRequest<{ resendAfterSec: number }>('POST', '/v1/auth/otp/request', { phone });
        return res.resendAfterSec;
      },
      verifyCode: async (phone, code) => {
        const deviceName = Device.modelName ?? undefined;
        const pair = await publicRequest<TokenPair>('POST', '/v1/auth/otp/verify', { phone, code, deviceName });
        await setSession(pair);
        setStatus('signedIn');
      },
      signInWithGoogle: async () => {
        const supabaseAccessToken = await googleSupabaseToken();
        if (__DEV__) console.log('[google sign-in] got Supabase token; calling our API at', API_URL);
        const deviceName = Device.modelName ?? undefined;
        const pair = await publicRequest<TokenPair>('POST', '/v1/auth/google', { supabaseAccessToken, deviceName });
        await setSession(pair);
        setStatus('signedIn');
      },
      signOut: async () => {
        await request('POST', '/v1/auth/logout').catch(() => undefined); // sign out locally even if offline
        await clearSession();
        setStatus('signedOut');
      },
      deleteAccount: async () => {
        await request('DELETE', '/v1/me');
        await clearSession();
        setStatus('signedOut');
      },
    }),
    [status],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}
