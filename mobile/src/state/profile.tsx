/**
 * "Who am I": the signed-in user's profile and preferences.
 *
 * A React Context makes it available to every screen, and AsyncStorage
 * saves it on the device. When we add a backend, this is the one place that
 * also syncs to the server; screens won't need to change.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { MyProfile } from '@/domain/types';

// v2: profiles now include prompts, skills, credits, voice and selfie.
const STORAGE_KEY = 'velora.me.v2';

type ProfileState = {
  /** False until the saved profile has been read from storage. */
  ready: boolean;
  me: MyProfile | null;
  save: (me: MyProfile) => void;
  update: (patch: Partial<MyProfile>) => void;
  reset: () => void;
};

const ProfileContext = createContext<ProfileState | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<MyProfile | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setMe(raw ? (JSON.parse(raw) as MyProfile) : null))
      .catch(() => setMe(null))
      .finally(() => setReady(true));
  }, []);

  const persist = useCallback((next: MyProfile | null) => {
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
export function useMe(): MyProfile {
  const { me } = useProfile();
  if (!me) throw new Error('No profile yet; this screen should be behind the onboarding guard');
  return me;
}
