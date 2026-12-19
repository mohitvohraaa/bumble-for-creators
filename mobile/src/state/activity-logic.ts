/**
 * Activity logic: swipes, likes, matches, chat messages, requests.
 *
 * Pure functions only (state in, new state out, no React). That makes the
 * rules easy to read, unit-test (activity-logic.test.ts), and later move to
 * the server unchanged. The React wrapper is ./activity.tsx.
 */
import { getHub } from '../domain/hubs';
import type { Creator } from '../domain/types';

export type Message = {
  id: string;
  from: 'me' | 'them' | 'system';
  kind: 'text' | 'like' | 'meetup' | 'system';
  text: string;
  /** For likes: which part of the profile was liked ("Their reel", a prompt…). */
  section?: string;
  hubId?: string;
  at: number;
};

export type ActivityState = {
  version: 1;
  decisions: Record<string, 'pass' | 'like'>;
  matches: Record<string, { createdAt: number }>;
  messages: Record<string, Message[]>;
  declined: string[];
  applied: string[];
  going: string[];
  feedLikes: string[];
};

export type LikeInput = { section?: string; note?: string };

export function emptyState(): ActivityState {
  return { version: 1, decisions: {}, matches: {}, messages: {}, declined: [], applied: [], going: [], feedLikes: [] };
}

function msg(creatorId: string, state: ActivityState, m: Omit<Message, 'id'>): Message {
  const n = (state.messages[creatorId]?.length ?? 0) + 1;
  return { ...m, id: `${creatorId}-${n}-${m.at}` };
}

function append(state: ActivityState, creatorId: string, m: Omit<Message, 'id'>): ActivityState {
  const message = msg(creatorId, state, m);
  return { ...state, messages: { ...state.messages, [creatorId]: [...(state.messages[creatorId] ?? []), message] } };
}

function createMatch(state: ActivityState, creator: Creator, mine: LikeInput | null, now: number): ActivityState {
  let next: ActivityState = { ...state, matches: { ...state.matches, [creator.id]: { createdAt: now } } };
  next = append(next, creator.id, { from: 'system', kind: 'system', text: `You and ${creator.name.split(' ')[0]} want to collab`, at: now });
  if (creator.likesYou) {
    next = append(next, creator.id, {
      from: 'them', kind: 'like', section: creator.likesYou.section, text: creator.likesYou.note ?? '', at: now,
    });
  }
  if (mine && (mine.section || mine.note)) {
    next = append(next, creator.id, { from: 'me', kind: 'like', section: mine.section, text: mine.note ?? '', at: now });
  }
  return next;
}

/** Swipe left. */
export function pass(state: ActivityState, creatorId: string): ActivityState {
  return { ...state, decisions: { ...state.decisions, [creatorId]: 'pass' } };
}

/** Undo a swipe left (likes can't be taken back: they may already be a match). */
export function undoPass(state: ActivityState, creatorId: string): ActivityState {
  if (state.decisions[creatorId] !== 'pass') return state;
  const { [creatorId]: _removed, ...decisions } = state.decisions;
  return { ...state, decisions };
}

/**
 * Swipe right, or like one section with an optional note.
 * It's a match when they already liked you.
 */
export function like(state: ActivityState, creator: Creator, input: LikeInput, now: number): { state: ActivityState; matched: boolean } {
  let next: ActivityState = { ...state, decisions: { ...state.decisions, [creator.id]: 'like' } };
  const matched = Boolean(creator.likesYou) && !state.matches[creator.id];
  if (matched) next = createMatch(next, creator, input, now);
  return { state: next, matched };
}

/** Accept someone from the "wants to work with you" inbox. */
export function acceptRequest(state: ActivityState, creator: Creator, now: number): ActivityState {
  return like(state, creator, {}, now).state;
}

export function declineRequest(state: ActivityState, creatorId: string): ActivityState {
  return { ...pass(state, creatorId), declined: [...state.declined, creatorId] };
}

export function sendMessage(state: ActivityState, creatorId: string, text: string, now: number): ActivityState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  return append(state, creatorId, { from: 'me', kind: 'text', text: trimmed, at: now });
}

export function proposeMeetup(state: ActivityState, creatorId: string, hubId: string, now: number): ActivityState {
  return append(state, creatorId, { from: 'me', kind: 'meetup', hubId, text: `Meet at ${getHub(hubId).name}?`, at: now });
}

/** Bring passed creators back into the deck (likes and matches stay). */
export function resetPasses(state: ActivityState): ActivityState {
  const decisions = Object.fromEntries(Object.entries(state.decisions).filter(([, d]) => d === 'like'));
  return { ...state, decisions, declined: [] };
}

export function toggleIn(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** Seed the conversations that exist on first launch. */
export function seedChats(
  state: ActivityState,
  chats: { creatorId: string; messages: { from: 'me' | 'them'; text: string; minutesAgo: number }[] }[],
  creators: Creator[],
  now: number,
): ActivityState {
  let next = state;
  for (const chat of chats) {
    const creator = creators.find((c) => c.id === chat.creatorId);
    if (!creator) continue;
    const start = now - Math.max(...chat.messages.map((m) => m.minutesAgo)) * 60_000 - 60_000;
    next = { ...next, decisions: { ...next.decisions, [creator.id]: 'like' }, matches: { ...next.matches, [creator.id]: { createdAt: start } } };
    next = append(next, creator.id, { from: 'system', kind: 'system', text: `You and ${creator.name.split(' ')[0]} want to collab`, at: start });
    for (const m of chat.messages) {
      next = append(next, creator.id, { from: m.from, kind: 'text', text: m.text, at: now - m.minutesAgo * 60_000 });
    }
  }
  return next;
}

// ---------- Selectors ----------

/** Has the user already acted on this creator (swiped, matched)? */
export function isDecided(state: ActivityState, creatorId: string): boolean {
  return creatorId in state.decisions || creatorId in state.matches;
}

/** Creators who liked you first and are still waiting for your answer. */
export function pendingRequests(state: ActivityState, creators: Creator[]): Creator[] {
  return creators.filter((c) => c.likesYou && !isDecided(state, c.id) && !state.declined.includes(c.id));
}

export type MatchRow = { creatorId: string; last?: Message; yourTurn: boolean; createdAt: number };

/**
 * Matches for the Rooms list (Hinge-style "Your turn"). It's your turn when
 * the last real message is theirs, or when nobody has written yet.
 */
export function matchRows(state: ActivityState): MatchRow[] {
  return Object.entries(state.matches)
    .map(([creatorId, { createdAt }]) => {
      const msgs = state.messages[creatorId] ?? [];
      const last = [...msgs].reverse().find((m) => m.kind !== 'system');
      const lastText = [...msgs].reverse().find((m) => m.kind === 'text' || m.kind === 'meetup');
      const yourTurn = !lastText || lastText.from === 'them';
      return { creatorId, last, yourTurn, createdAt };
    })
    .sort((a, b) => Number(b.yourTurn) - Number(a.yourTurn) || (b.last?.at ?? b.createdAt) - (a.last?.at ?? a.createdAt));
}

/** Safety: hide text containing any of the user's hidden words (Hinge-style). */
export function containsHiddenWord(text: string | undefined, hiddenWords: string[]): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  return hiddenWords.some((w) => w.trim() && lower.includes(w.trim().toLowerCase()));
}
