/**
 * App state: "who am I and what am I looking for".
 *
 * A React Context makes the profile available to every screen, and
 * AsyncStorage saves it on the device so it survives closing the app.
 * When we add a backend, this is the one place that will also sync to the
 * server; screens won't need to change.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Seeker } from '@/domain/types';

const STORAGE_KEY = 'velora.me.v1';

type ProfileState = {
  /** False until we've read the saved profile from storage. */
  ready: boolean;
  me: Seeker | null;
  save: (me: Seeker) => void;
  update: (patch: Partial<Seeker>) => void;
  reset: () => void;
};

const ProfileContext = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Seeker | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setMe(raw ? (JSON.parse(raw) as Seeker) : null))
      .catch(() => setMe(null))
      .finally(() => setReady(true));
  }, []);

  const persist = useCallback((next: Seeker | null) => {
    setMe(next);
    if (next) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo<ProfileState>(
    () => ({
      ready,
      me,
      save: persist,
      update: (patch) => me && persist({ ...me, ...patch }),
      reset: () => persist(null),
    }),
    [ready, me, persist],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileState {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}

/** For screens that only render after onboarding (guarded by the router). */
export function useMe(): Seeker {
  const { me } = useProfile();
  if (!me) throw new Error('No profile yet; this screen should be behind the onboarding guard');
  return me;
}
