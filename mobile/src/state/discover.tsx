/**
 * The people you can see: your Discover deck, who liked you, and your matches,
 * from GET /v1/discover. The server picks and orders them (api/src/modules/discover).
 *
 * Loads after sign-in, and again when your profile or filters are saved, after
 * an undo or a new match, when the deck runs low, and when refresh() is called.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { request } from '@/api/client';
import { getCreator } from '@/data/sample-creators';
import type { RoleId } from '@/domain/taxonomy';
import type { Creator } from '@/domain/types';
import type { Match } from '@/matching/score';

import { useActivity } from './activity';
import { isDecided, pendingRequests } from './activity-logic';
import { useProfile } from './profile';
import { useSession } from './session';

type Response = { deck: Match[]; hasMore: boolean; requests: Creator[]; matches: { creator: Creator; matchedAt: string }[] };

/** Load the next cards when this few are left. */
const LOW_DECK = 10;

type Data = { loaded: boolean; error: unknown; deck: Match[]; hasMore: boolean; requests: Creator[]; people: Record<string, Creator> };
const EMPTY: Data = { loaded: false, error: null, deck: [], hasMore: false, requests: [], people: {} };

type DiscoverState = {
  loaded: boolean;
  /** Set when the last load failed (usually offline); call refresh(). */
  error: unknown;
  /** Best match first, without the people you already swiped on, and only `roles` if you picked any. */
  deck: Match[];
  /** More people than `deck` are waiting on the server. */
  hasMore: boolean;
  /** "What they make" in the filters. Empty means everyone. Forgotten when the app closes. */
  roles: RoleId[];
  setRoles: (roles: RoleId[]) => void;
  /** People who liked you and wait for an answer. */
  requests: Creator[];
  /** Everyone seen since sign-in, by id. */
  people: Record<string, Creator>;
  refresh: () => void;
};

const DiscoverContext = createContext<DiscoverState | null>(null);

export function DiscoverProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const { me, version: profileVersion } = useProfile();
  const { state: activity, version: activityVersion, mergeMatches } = useActivity();
  const [data, setData] = useState<Data>(EMPTY);
  const [tick, setTick] = useState(0);
  const [roles, setRoles] = useState<RoleId[]>([]);
  const enabled = status === 'signedIn' && me !== null;

  const deck = useMemo(() => data.deck.filter((m) => !isDecided(activity, m.creator.id)), [data.deck, activity]);
  // Wait for the outbox, or the server would send people you just swiped on.
  const runningLow = data.hasMore && deck.length < LOW_DECK && activity.outbox.length === 0;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    request<Response>('GET', '/v1/discover').then(
      (res) => {
        if (cancelled) return;
        const seen = [...res.deck.map((m) => m.creator), ...res.requests, ...res.matches.map((m) => m.creator)];
        setData((d) => ({ ...res, loaded: true, error: null, people: { ...d.people, ...Object.fromEntries(seen.map((c) => [c.id, c])) } }));
        mergeMatches(res.matches);
      },
      (error) => !cancelled && setData((d) => ({ ...d, loaded: true, error })),
    );
    return () => {
      cancelled = true;
    };
  }, [enabled, profileVersion, activityVersion, runningLow, tick, mergeMatches]);

  // Forget everyone on sign-out: the next person has their own deck.
  useEffect(() => {
    if (enabled)
      return () => {
        setData(EMPTY);
        setRoles([]);
      };
  }, [enabled]);

  const refresh = useCallback(() => setTick((n) => n + 1), []);
  const value = useMemo<DiscoverState>(
    () => ({
      loaded: data.loaded,
      error: data.error,
      // shortcut: looks through the cards already on the phone (the best 50), filter on the server once towns have more people.
      deck: roles.length ? deck.filter((m) => m.creator.roles.some((r) => roles.includes(r))) : deck,
      hasMore: data.hasMore,
      roles,
      setRoles,
      requests: pendingRequests(activity, data.requests), people: data.people,
      refresh,
    }),
    [data, deck, roles, activity, refresh],
  );
  return <DiscoverContext.Provider value={value}>{children}</DiscoverContext.Provider>;
}

export function useDiscover(): DiscoverState {
  const ctx = useContext(DiscoverContext);
  if (!ctx) throw new Error('useDiscover must be used inside <DiscoverProvider>');
  return ctx;
}

/** One person by id. Board authors are sample data, so fall back to that list (without its pretend likes). */
export function usePerson(id: string): Creator | undefined {
  const known = useDiscover().people[id];
  const sample = known ? undefined : getCreator(id);
  return known ?? (sample && { ...sample, likesYou: undefined });
}
