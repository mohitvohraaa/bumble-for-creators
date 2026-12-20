/**
 * Your own account and profile. (Other people's profiles are served by
 * Discover, which returns a public subset: no phone, preferences or hidden words.)
 */
import { eq, sql } from 'drizzle-orm';

import type { Db } from '../../db/client.ts';
import { profiles, users } from '../../db/schema.ts';
import { ApiError, notFound } from '../../http/errors.ts';
import { keepOnly } from '../photos/service.ts';
import type { ProfileInput } from './validation.ts';

type ProfileRow = typeof profiles.$inferSelect;

/** The shape the app's MyProfile uses (camelCase, same field names). */
function toDto(p: ProfileRow) {
  const { userId: _u, createdAt: _c, updatedAt, ...rest } = p;
  return { ...rest, updatedAt: updatedAt.toISOString() };
}

export async function getMe(db: Db, userId: string) {
  const [row] = await db
    .select({ user: users, profile: profiles })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  if (!row || row.user.status !== 'active') throw notFound('Account');
  return {
    user: {
      id: row.user.id,
      phone: row.user.phoneE164,
      email: row.user.email,
      adultConfirmedAt: row.user.adultConfirmedAt?.toISOString() ?? null,
    },
    profile: row.profile ? toDto(row.profile) : null,
  };
}

/** Create or fully replace the profile: one upsert, one round trip. */
export async function putProfile(db: Db, userId: string, input: ProfileInput, now: Date) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .update(users)
      .set({ adultConfirmedAt: sql`coalesce(${users.adultConfirmedAt}, ${now})` })
      .where(eq(users.id, userId))
      .returning({ phone: users.phoneE164 });
    if (input.photos) await keepOnly(tx, userId, input.photos);
    const values = { headline: null, bio: '', ...input, updatedAt: now };
    const [row] = await tx
      .insert(profiles)
      .values({
        userId,
        ...values,
        // A stored phone number was proven with a code. Google users have none, so they start unverified.
        verificationTier: user?.phone ? 1 : 0,
        createdAt: now,
      })
      .onConflictDoUpdate({ target: profiles.userId, set: values })
      .returning();
    if (!row) throw new Error('profile upsert failed');
    return toDto(row);
  });
}

export async function patchProfile(db: Db, userId: string, patch: Partial<ProfileInput>, now: Date) {
  return db.transaction(async (tx) => {
    if (patch.photos) await keepOnly(tx, userId, patch.photos);
    const [row] = await tx
      .update(profiles)
      .set({ ...patch, updatedAt: now })
      .where(eq(profiles.userId, userId))
      .returning();
    if (!row) throw new ApiError(404, 'profile_missing', 'Create the profile first (PUT)');
    return toDto(row);
  });
}

/** Permanent: removes the user, profile and sessions (cascade). App-store and DPDP requirement. */
export async function deleteAccount(db: Db, userId: string) {
  await db.delete(users).where(eq(users.id, userId));
}
