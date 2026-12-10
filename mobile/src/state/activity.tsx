/**
 * React wrapper around ./activity-logic: holds swipes, matches and chats,
 * saves them on the device, and exposes simple actions to screens.
 * The rules themselves live in activity-logic.ts (pure and unit-tested).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { SAMPLE_CREATORS } from '@/data/sample-creators';
import { SEED_CHATS } from '@/data/sample-community';
import type { Creator } from '@/domain/types';

import * as logic from './activity-logic';

const STORAGE_KEY = 'velora.activity.v1';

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
  toggleFeedLike: (postId: string) => void;
  clearAll: () => void;
};

type ActivityContextValue = { ready: boolean; state: logic.ActivityState } & Actions;

const ActivityContext = createContext<ActivityContextValue | null>(null);

function freshState(): logic.ActivityState {
  return logic.seedChats(logic.emptyState(), SEED_CHATS, SAMPLE_CREATORS, Date.now());
}

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<logic.ActivityState>(logic.emptyState);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setState(raw ? (JSON.parse(raw) as logic.ActivityState) : freshState()))
      .catch(() => setState(freshState()))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [ready, state]);

  const value = useMemo<ActivityContextValue>(() => {
    const apply = (fn: (s: logic.ActivityState) => logic.ActivityState) => setState((s) => fn(s));
    return {
      ready,
      state,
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
      toggleFeedLike: (id) => apply((s) => ({ ...s, feedLikes: logic.toggleIn(s.feedLikes, id) })),
      clearAll: () => setState(freshState()),
    };
  }, [ready, state]);

  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity(): ActivityContextValue {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error('useActivity must be used inside <ActivityProvider>');
  return ctx;
}
