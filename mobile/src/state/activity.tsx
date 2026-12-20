/**
 * React wrapper around ./activity-logic: holds swipes, matches and chats,
 * saves them on the device, sends swipes to the server (retrying when
 * offline), and exposes simple actions to screens.
 * The rules themselves live in activity-logic.ts (pure and unit-tested).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ApiError, request } from '@/api/client';
import type { Creator } from '@/domain/types';

import * as logic from './activity-logic';
import { useSession } from './session';

const STORAGE_KEY = 'velora.activity.v2';
const RETRY_MS = 5_000;

/** Send one swipe. Resolves with true when the server's lists changed in a way this phone can't work out itself. */
async function send(op: logic.Outgoing): Promise<boolean> {
  if (op.action === 'reset') await request('DELETE', '/v1/swipes');
  else if (op.action === 'undo') await request('DELETE', `/v1/swipes/${op.targetId}`);
  else {
    const { targetId, ...body } = op;
    const { matched } = await request<{ matched: boolean }>('PUT', `/v1/swipes/${targetId}`, body);
    return matched;
  }
  return true;
}

type Actions = {
  pass: (creatorId: string) => void;
  undoPass: (creatorId: string) => void;
  /** Returns true when it's a match. */
  like: (creator: Creator, input?: logic.LikeInput) => boolean;
  acceptRequest: (creator: Creator) => void;
  declineRequest: (creatorId: string) => void;
  sendMessage: (creatorId: string, text: string) => void;
  proposeMeetup: (creatorId: string, hubId: string) => void;
  resetPasses: () => void;
  toggleApplied: (postId: string) => void;
  toggleGoing: (eventId: string) => void;
  mergeMatches: (matches: { creator: Creator; matchedAt: string }[]) => void;
};

type ActivityContextValue = {
  ready: boolean;
  state: logic.ActivityState;
  /** Goes up when Discover should be loaded again (undo, reset, new match). */
  version: number;
} & Actions;

const ActivityContext = createContext<ActivityContextValue | null>(null);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<logic.ActivityState>(logic.emptyState);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setState(JSON.parse(raw) as logic.ActivityState))
      .catch(() => undefined) // unreadable: start empty
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [ready, state]);

  // Signed out: the next person on this phone must not see, or send, this person's swipes and chats.
  const [lastStatus, setLastStatus] = useState(status);
  if (status !== lastStatus) {
    setLastStatus(status);
    if (status === 'signedOut') setState(logic.emptyState());
  }

  // Send the oldest waiting swipe; removing it from the outbox starts the next one.
  const next = state.outbox[0];
  useEffect(() => {
    if (!ready || !next || status !== 'signedIn') return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = () => setState((s) => ({ ...s, outbox: s.outbox.filter((o) => o !== next) }));
    send(next).then(
      (changed) => {
        if (cancelled) return;
        done();
        if (changed) setVersion((n) => n + 1);
      },
      (err) => {
        if (cancelled) return;
        // 400 or 404 will never work (they deleted their account): drop it. Anything else is worth another try.
        if (err instanceof ApiError && (err.status === 400 || err.status === 404)) done();
        else timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
      },
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready, next, status, attempt]);

  const mergeMatches = useCallback<Actions['mergeMatches']>((matches) => setState((s) => logic.mergeMatches(s, matches)), []);

  const value = useMemo<ActivityContextValue>(() => {
    const apply = (fn: (s: logic.ActivityState) => logic.ActivityState) => setState((s) => fn(s));
    return {
      ready,
      state,
      version,
      mergeMatches,
      pass: (id) => apply((s) => logic.pass(s, id)),
      undoPass: (id) => apply((s) => logic.undoPass(s, id)),
      like: (creator, input = {}) => {
        // Decide synchronously so the caller can navigate straight to the chat.
        const result = logic.like(stateRef.current, creator, input, Date.now());
        stateRef.current = result.state;
        setState(result.state);
        return result.matched;
      },
      acceptRequest: (creator) => apply((s) => logic.acceptRequest(s, creator, Date.now())),
      declineRequest: (id) => apply((s) => logic.declineRequest(s, id)),
      sendMessage: (id, text) => apply((s) => logic.sendMessage(s, id, text, Date.now())),
      proposeMeetup: (id, hubId) => apply((s) => logic.proposeMeetup(s, id, hubId, Date.now())),
      resetPasses: () => apply(logic.resetPasses),
      toggleApplied: (id) => apply((s) => ({ ...s, applied: logic.toggleIn(s.applied, id) })),
      toggleGoing: (id) => apply((s) => ({ ...s, going: logic.toggleIn(s.going, id) })),
    };
  }, [ready, state, version, mergeMatches]);

  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity(): ActivityContextValue {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error('useActivity must be used inside <ActivityProvider>');
  return ctx;
}
