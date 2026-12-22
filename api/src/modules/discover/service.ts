/**
 * Discover: who you see, in what order, and what happens when you swipe.
 *
 * 1. Postgres narrows everyone down to people you can see: active, in reach,
 *    allowed by your filters, not swiped yet.
 * 2. The matching engine (shared with the app) scores and orders them.
 * 3. If too few people are in reach (and you haven't turned it off), people
 *    further away follow, nearest first, so the deck never runs dry.
 *
 * Other people only ever leave this file through toCreator(), which lists the
 * public fields one by one: no phone, email, preferences, radius or hidden words.
 */
import { and, eq, inArray, isNull, ne, or, gte, sql } from 'drizzle-orm';

import type { Creator, IncomingLike, Seeker } from '../../../../mobile/src/domain/types.ts';
import { distanceKm } from '../../../../mobile/src/matching/geo.ts';
import { MIN_IN_REACH, rankCandidates } from '../../../../mobile/src/matching/score.ts';
import type { Db } from '../../db/client.ts';
import { profiles, swipes, users } from '../../db/schema.ts';
import { ApiError, notFound } from '../../http/errors.ts';
import { PLACES } from '../../vocab.ts';

/** Cards sent per request; the app asks again when it runs low. */
export const DECK_SIZE = 50;

type ProfileRow = typeof profiles.$inferSelect;

function toCreator(p: ProfileRow, likesYou?: IncomingLike): Creator {
  // IDs were checked against the shared vocabulary when the profile was saved.
  return {
    id: p.userId,
    name: p.name,
    headline: p.headline ?? undefined,
    bio: p.bio,
    roles: p.roles,
    lookingFor: p.lookingFor,
    townId: p.townId,
    languages: p.languages,
    terms: p.terms,
    openToOnline: p.openToOnline,
    intention: p.intention,
    availability: p.availability,
    prompts: p.prompts,
    skills: p.skills,
    credits: p.credits,
    photos: p.photos,
    platforms: p.platforms,
    completedCollabs: p.completedCollabs,
    responseRate: p.responseRate,
    verificationTier: p.verificationTier,
    likesYou,
  } as Creator;
}

const toLike = (s: { section: string | null; note: string | null }): IncomingLike => ({
  section: s.section ?? 'profile',
  note: s.note ?? undefined,
});

/** Everything the app needs to show people: the deck, who liked you, and your matches. */
export async function getDiscover(db: Db, userId: string) {
  const [me] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (!me) throw new ApiError(404, 'profile_missing', 'Create the profile first (PUT /v1/me/profile)');

  const mine = db.select().from(swipes).where(eq(swipes.userId, userId)).as('mine');
  const theirs = db.select().from(swipes).where(and(eq(swipes.targetId, userId), eq(swipes.action, 'like'))).as('theirs');
  const people = () =>
    db
      .select({ profile: profiles, section: theirs.section, note: theirs.note, theirLikeAt: theirs.createdAt, myLikeAt: mine.createdAt })
      .from(profiles)
      .innerJoin(users, and(eq(users.id, profiles.userId), eq(users.status, 'active')))
      .leftJoin(mine, eq(mine.targetId, profiles.userId))
      .leftJoin(theirs, eq(theirs.userId, profiles.userId));

  const townsInReach = PLACES.filter((p) => distanceKm(me.townId, p.id) <= me.radiusKm).map((p) => p.id);
  const includeRemote = me.preferences.includeOnline;
  // On unless turned off: older profiles don't have the setting yet.
  const expandWhenEmpty = me.preferences.expandWhenEmpty !== false;
  /** People you haven't swiped on, allowed by your filters; `anywhere` drops the distance limit. */
  const unseen = (anywhere: boolean) =>
    people().where(
      and(
        ne(profiles.userId, userId),
        isNull(mine.action),
        anywhere ? undefined : or(inArray(profiles.townId, townsInReach), includeRemote && me.openToOnline ? eq(profiles.openToOnline, true) : undefined),
        me.preferences.verifiedOnly ? gte(profiles.verificationTier, 2) : undefined,
      ),
    );

  const [nearby, likedMe] = await Promise.all([
    // shortcut: scores everyone in reach in memory, fine to a few thousand people per area; then cap and pre-rank in SQL.
    unseen(false),
    people().where(and(eq(theirs.action, 'like'), or(isNull(mine.action), eq(mine.action, 'like')))),
  ]);
  // Too few people within your distance: look everywhere, and the engine puts the ones further away last.
  // shortcut: loads everyone in the country; fine for the pilot, needs a distance-ordered SQL query at scale.
  const candidates = expandWhenEmpty && nearby.length < MIN_IN_REACH ? await unseen(true) : nearby;

  const like = (r: (typeof candidates)[number]) => (r.theirLikeAt ? toLike(r) : undefined);
  const deck = rankCandidates(me as unknown as Seeker, candidates.map((r) => toCreator(r.profile, like(r))), { includeRemote, expandWhenEmpty });

  const latestFirst = [...likedMe].sort((a, b) => b.theirLikeAt!.getTime() - a.theirLikeAt!.getTime());
  return {
    deck: deck.slice(0, DECK_SIZE),
    hasMore: deck.length > DECK_SIZE,
    requests: latestFirst.filter((r) => !r.myLikeAt).map((r) => toCreator(r.profile, toLike(r))),
    matches: latestFirst
      .filter((r) => r.myLikeAt)
      .map((r) => ({
        creator: toCreator(r.profile, toLike(r)),
        matchedAt: new Date(Math.max(r.theirLikeAt!.getTime(), r.myLikeAt!.getTime())).toISOString(),
      })),
  };
}

export type SwipeInput = { action: 'like' | 'pass'; section?: string; note?: string };

/** Save a swipe. Safe to send twice. A like is final: it may already be a match. */
export async function swipe(db: Db, userId: string, targetId: string, input: SwipeInput, now: Date): Promise<{ matched: boolean }> {
  if (userId === targetId) throw new ApiError(400, 'invalid_request', 'You cannot swipe on yourself');
  const [target] = await db
    .select({ id: users.id })
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(and(eq(users.id, targetId), eq(users.status, 'active')))
    .limit(1);
  if (!target) throw notFound('Creator');

  const values = { action: input.action, section: input.section ?? null, note: input.note ?? null, createdAt: now };
  await db
    .insert(swipes)
    .values({ userId, targetId, ...values })
    .onConflictDoUpdate({ target: [swipes.userId, swipes.targetId], set: values, setWhere: ne(swipes.action, 'like') });

  // Read after our own row is saved, so when two people like each other at once, at least one sees the match.
  const both = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(swipes)
    .where(and(eq(swipes.action, 'like'), or(and(eq(swipes.userId, userId), eq(swipes.targetId, targetId)), and(eq(swipes.userId, targetId), eq(swipes.targetId, userId)))));
  return { matched: both[0]?.n === 2 };
}

/** Undo one skip, or all of them when no target is given. Likes stay. */
export async function undoPass(db: Db, userId: string, targetId?: string) {
  await db.delete(swipes).where(and(eq(swipes.userId, userId), eq(swipes.action, 'pass'), targetId ? eq(swipes.targetId, targetId) : undefined));
}
