/**
 * Matching v0: transparent, rules-based scoring.
 *
 * Every candidate gets a 0-100 score built from five signals. Each signal
 * also produces a human-readable reason, so the app can always explain
 * "why you're seeing this person". We start with rules because there is no
 * data to learn from yet; later the weights can be tuned (or learned) from
 * which matches turn into completed collaborations.
 *
 * This module has no React or React Native imports, so it can run on the
 * server later and is unit-tested on its own.
 */
import { getPlace } from '../domain/places';
import { LANGUAGES, ROLES, TERMS, type RoleId } from '../domain/taxonomy';
import type { Creator, Seeker } from '../domain/types';
import { complementStrength } from './complements';
import { distanceBand, distanceKm, type DistanceBand } from './geo';

export const WEIGHTS = {
  role: 0.4,
  distance: 0.25,
  language: 0.15,
  terms: 0.1,
  reliability: 0.1,
} as const;

export type Signal = keyof typeof WEIGHTS;

/** One line of “Why you two fit”. The signal decides its icon. */
export type Reason = { signal: Signal; text: string };

export type Match = {
  creator: Creator;
  score: number; // 0..100
  band: DistanceBand;
  remote: boolean; // only reachable because both are open to online collabs
  breakdown: Record<Signal, number>; // each 0..1
  reasons: Reason[]; // strongest first
};

export type MatchOptions = {
  /** Include creators beyond the radius when both sides are open to online work. */
  includeRemote: boolean;
};

function roleSignal(me: Seeker, them: Creator): { value: number; reason: string } {
  const wanted = them.roles.find((r) => me.lookingFor.includes(r));
  if (wanted) {
    return { value: 1, reason: `${ROLES[wanted].does}, which you need` };
  }
  let best = 0;
  let bestPair: [RoleId, RoleId] = [me.roles[0]!, them.roles[0]!];
  for (const mine of me.roles) {
    for (const theirs of them.roles) {
      const s = complementStrength(mine, theirs);
      if (s > best) {
        best = s;
        bestPair = [mine, theirs];
      }
    }
  }
  const [mine, theirs] = bestPair;
  const reason =
    mine === theirs
      ? `Also works in ${ROLES[theirs].craft.toLowerCase()}`
      : `${ROLES[theirs].craft} goes well with ${ROLES[mine].craft.toLowerCase()}`;
  return { value: best, reason };
}

function languageSignal(me: Seeker, them: Creator): { value: number; reason?: string } {
  const shared = me.languages.filter((l) => them.languages.includes(l));
  if (shared.length === 0) return { value: 0 };
  const value = 0.6 + 0.4 * (shared.length / me.languages.length);
  return { value, reason: `Both speak ${shared.map((l) => LANGUAGES[l].english).join(' and ')}` };
}

function termsSignal(me: Seeker, them: Creator): { value: number; reason?: string } {
  const shared = me.terms.filter((t) => them.terms.includes(t));
  if (shared.length === 0) return { value: 0 };
  return { value: 1, reason: `Both fine with ${shared.map((t) => TERMS[t].label.toLowerCase()).join(' and ')}` };
}

/**
 * Reliability from facts (completed collabs, response rate, verification).
 * Newcomers get a floor so they aren't buried before they've had a chance:
 * the app is for emerging creators, not just established ones.
 */
export const NEWCOMER_FLOOR = 0.45;

function reliabilitySignal(them: Creator): { value: number; reason?: string } {
  const collabs = Math.min(1, Math.log2(1 + them.completedCollabs) / 4);
  let value = 0.5 * collabs + 0.3 * them.responseRate + 0.2 * (them.verificationTier / 3);
  if (them.completedCollabs === 0) value = Math.max(value, NEWCOMER_FLOOR);
  const reason =
    them.completedCollabs > 0
      ? `${them.completedCollabs} collab${them.completedCollabs === 1 ? '' : 's'} done on Velora`
      : 'New here, you could be their first collab';
  return { value, reason };
}

/** Score one candidate, or return null if they're out of reach. */
export function scoreCandidate(me: Seeker, them: Creator, options: MatchOptions): Match | null {
  const km = distanceKm(me.townId, them.townId);
  const withinRadius = km <= me.radiusKm;
  const remote = !withinRadius;
  if (remote && !(options.includeRemote && me.openToOnline && them.openToOnline)) return null;

  const band = distanceBand(km);
  const role = roleSignal(me, them);
  const language = languageSignal(me, them);
  const terms = termsSignal(me, them);
  const reliability = reliabilitySignal(them);

  const breakdown: Record<Signal, number> = {
    role: role.value,
    distance: remote ? Math.min(band.score, 0.2) : band.score,
    language: language.value,
    terms: terms.value,
    reliability: reliability.value,
  };

  const total = (Object.keys(WEIGHTS) as Signal[]).reduce((sum, k) => sum + WEIGHTS[k] * breakdown[k], 0);

  const place = getPlace(them.townId);
  const distanceReason = remote
    ? `Works online, based in ${place.name}`
    : band.id === 'same-town'
      ? `Also in ${place.name}`
      : `${band.label} away, in ${place.name}`;

  // Reasons ordered by how much each signal contributed to the score.
  const reasons = (
    [
      ['role', role.reason],
      ['distance', distanceReason],
      ['language', language.reason],
      ['terms', terms.reason],
      ['reliability', reliability.reason],
    ] as [Signal, string | undefined][]
  )
    .filter((entry): entry is [Signal, string] => Boolean(entry[1]))
    .sort(([a], [b]) => WEIGHTS[b] * breakdown[b] - WEIGHTS[a] * breakdown[a])
    .map(([signal, text]) => ({ signal, text }));

  return { creator: them, score: Math.round(total * 100), band, remote, breakdown, reasons };
}

/** Rank everyone: best score first, ties broken by id so the order is stable. */
export function rankCandidates(me: Seeker, candidates: Creator[], options: MatchOptions): Match[] {
  return candidates
    .map((c) => scoreCandidate(me, c, options))
    .filter((m): m is Match => m !== null)
    .sort((a, b) => b.score - a.score || a.creator.id.localeCompare(b.creator.id));
}
