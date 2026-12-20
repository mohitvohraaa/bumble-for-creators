/**
 * "Who am I": the signed-in user's profile, synced with the server.
 *
 * - Loaded from GET /v1/me after sign-in. Must be online (v1 decision).
 * - save(): the whole profile (end of onboarding) → PUT, waits for the server.
 * - update(): one change → shown at once, sent with PATCH; rolled back if the server refuses.
 * - The voice prompt and selfie stay on this phone (only photos are uploaded).
 * - A profile saved on the phone before sign-in existed is uploaded once.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { request } from '@/api/client';
import type { MyProfile } from '@/domain/types';

import { useSession } from './session';

/** Profiles saved by the pre-login prototype. Uploaded once, then removed. */
const LEGACY_KEY = 'velora.me.v2';
/** Voice prompt and selfie: on-device only for now. */
const MEDIA_KEY = 'velora.media.v1';

type Media = Pick<MyProfile, 'voice' | 'selfie'>;

/** Fields the server stores. Anything else (media, server-only fields) is never sent. */
const SERVER_FIELDS = [
  'name', 'roles', 'lookingFor', 'townId', 'radiusKm', 'languages', 'terms', 'openToOnline',
  'intention', 'availability', 'skills', 'credits', 'prompts', 'photos', 'preferences', 'hiddenWords',
] as const satisfies readonly (keyof MyProfile)[];

function pickServerFields(p: Partial<MyProfile>) {
  return Object.fromEntries(SERVER_FIELDS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
}

type ProfileState = {
  /** False until the profile has been loaded (or we know there is none). */
  ready: boolean;
  /** Set when loading failed (usually offline); call retry(). */
  loadError: unknown;
  retry: () => void;
  me: MyProfile | null;
  /** Goes up each time the server has saved a change, so Discover can reload. */
  version: number;
  /** Last failed background update, for a toast or banner. */
  syncError: unknown;
  save: (me: MyProfile) => Promise<void>;
  update: (patch: Partial<MyProfile>) => void;
};

const ProfileContext = createContext<ProfileState | null>(null);

/** The result of loading the profile for one sign-in (`key` = which load it belongs to). */
type Loaded = { key: string; me: MyProfile | null; error: unknown };

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [syncError, setSyncError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);
  const key = `${status}:${attempt}`;

  useEffect(() => {
    if (status === 'signedOut') AsyncStorage.removeItem(MEDIA_KEY);
    if (status !== 'signedIn') return;
    let cancelled = false;
    (async () => {
      const [{ profile }, mediaRaw] = await Promise.all([
        request<{ profile: MyProfile | null }>('GET', '/v1/me'),
        AsyncStorage.getItem(MEDIA_KEY),
      ]);
      let server = profile;
      let media: Media = mediaRaw ? JSON.parse(mediaRaw) : {};
      if (!server) {
        const legacyRaw = await AsyncStorage.getItem(LEGACY_KEY);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw) as MyProfile;
          server = (await request<{ profile: MyProfile }>('PUT', '/v1/me/profile', { ...pickServerFields(legacy), adultConfirmed: true })).profile;
          media = { voice: legacy.voice, selfie: legacy.selfie };
          await AsyncStorage.setItem(MEDIA_KEY, JSON.stringify(media));
          await AsyncStorage.removeItem(LEGACY_KEY);
        }
      }
      return server ? { ...server, ...media } : null;
    })().then(
      (me) => !cancelled && setLoaded({ key, me, error: null }),
      (error) => !cancelled && setLoaded({ key, me: null, error }),
    );
    return () => {
      cancelled = true;
    };
  }, [status, key]);

  // Signed out: no profile, nothing to load. Signed in: ready once this sign-in's load has finished.
  const current = status === 'signedIn' && loaded?.key === key ? loaded : null;
  const ready = status === 'signedOut' || current !== null;
  const me = current?.me ?? null;

  const setMe = useCallback(
    (fn: (cur: MyProfile | null) => MyProfile | null) => setLoaded((l) => (l && l.key === key ? { ...l, me: fn(l.me) } : l)),
    [key],
  );

  const saveMedia = useCallback((next: MyProfile) => {
    AsyncStorage.setItem(MEDIA_KEY, JSON.stringify({ voice: next.voice, selfie: next.selfie }));
  }, []);

  const save = useCallback(
    async (next: MyProfile) => {
      // Onboarding has checked the birthday: nobody under 18 gets here.
      const { profile } = await request<{ profile: MyProfile }>('PUT', '/v1/me/profile', { ...pickServerFields(next), adultConfirmed: true });
      saveMedia(next);
      setMe(() => ({ ...profile, voice: next.voice, selfie: next.selfie }));
      setVersion((n) => n + 1);
    },
    [saveMedia, setMe],
  );

  const update = useCallback(
    (patch: Partial<MyProfile>) => {
      const before = me;
      if (!before) return;
      const next = { ...before, ...patch };
      setMe(() => next);
      setSyncError(null);
      if ('voice' in patch || 'selfie' in patch) saveMedia(next);
      const serverPatch = pickServerFields(patch);
      if (Object.keys(serverPatch).length === 0) return;
      request('PATCH', '/v1/me/profile', serverPatch).then(
        () => setVersion((n) => n + 1),
        (err) => {
          // Roll back only the fields this update touched, keeping any newer edits.
          const restore = Object.fromEntries(Object.keys(serverPatch).map((k) => [k, before[k as keyof MyProfile]]));
          setMe((cur) => (cur ? { ...cur, ...restore } : cur));
          setSyncError(err);
        },
      );
    },
    [me, saveMedia, setMe],
  );

  const value = useMemo<ProfileState>(
    () => ({ ready, loadError: current?.error ?? null, retry: () => setAttempt((n) => n + 1), me, version, syncError, save, update }),
    [ready, current, me, version, syncError, save, update],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileState {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}

/** For screens that only render after onboarding (guarded by the router). */
export function useMe(): MyProfile {
  const { me } = useProfile();
  if (!me) throw new Error('No profile yet; this screen should be behind the onboarding guard');
  return me;
}
