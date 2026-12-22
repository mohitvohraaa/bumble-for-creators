/**
 * Database tables for identity (users, OTP, sessions) and profiles.
 * Changing anything here? Run `npm run db:generate` to create a migration,
 * then commit the generated SQL in drizzle/ together with this file.
 */
import { sql } from 'drizzle-orm';
import { boolean, check, customType, index, inet, jsonb, pgTable, primaryKey, real, smallint, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import { uuidv7 } from '../lib/ids.ts';

const id = () => uuid('id').primaryKey().$defaultFn(() => uuidv7());
const ts = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => ts('created_at').notNull().defaultNow();
const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' });
const ids = (name: string) => text(name).array().notNull().default(sql`'{}'::text[]`);

export const users = pgTable(
  'users',
  {
    id: id(),
    /** Null for accounts created with Google. */
    phoneE164: text('phone_e164').unique(),
    /** Lower-cased, from Google. Null for phone accounts. */
    email: text('email').unique(),
    status: text('status', { enum: ['active', 'suspended', 'deleted'] }).notNull().default('active'),
    adultConfirmedAt: ts('adult_confirmed_at'),
    /** Made-up people from `npm run db:seed`, so they can be found and deleted. */
    isSample: boolean('is_sample').notNull().default(false),
    createdAt: createdAt(),
    deletedAt: ts('deleted_at'),
  },
  (t) => [check('users_status_check', sql`${t.status} in ('active', 'suspended', 'deleted')`)],
);

/**
 * Sign-in methods other than phone, one row per (provider, provider account).
 * provider_uid for 'google' is the Supabase Auth user id (the token's sub).
 */
export const authIdentities = pgTable(
  'auth_identities',
  {
    id: id(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider', { enum: ['google'] }).notNull(),
    providerUid: text('provider_uid').notNull(),
    createdAt: createdAt(),
    lastUsedAt: ts('last_used_at').notNull().defaultNow(),
  },
  (t) => [
    unique('auth_identities_provider_uid_key').on(t.provider, t.providerUid),
    index('auth_identities_user_idx').on(t.userId),
    check('auth_identities_provider_check', sql`${t.provider} in ('google')`),
  ],
);

/** One row per code sent. Rows older than a day are deleted by a cleanup job. */
export const otpChallenges = pgTable(
  'otp_challenges',
  {
    id: id(),
    phoneE164: text('phone_e164').notNull(),
    /** HMAC-SHA256 of the code with a server secret; the plain code is never stored. */
    codeHash: text('code_hash').notNull(),
    attempts: smallint('attempts').notNull().default(0),
    expiresAt: ts('expires_at').notNull(),
    consumedAt: ts('consumed_at'),
    createdAt: createdAt(),
    ip: inet('ip'),
  },
  (t) => [
    index('otp_challenges_phone_created_idx').on(t.phoneE164, t.createdAt.desc()),
    index('otp_challenges_ip_created_idx').on(t.ip, t.createdAt.desc()),
  ],
);

/** One row per signed-in device. Only a hash of the refresh token is stored. */
export const sessions = pgTable(
  'sessions',
  {
    id: id(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    refreshTokenHash: text('refresh_token_hash').notNull().unique(),
    deviceName: text('device_name'),
    createdAt: createdAt(),
    lastUsedAt: ts('last_used_at').notNull().defaultNow(),
    expiresAt: ts('expires_at').notNull(),
    revokedAt: ts('revoked_at'),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export type PromptAnswer = { promptId: string; answer: string };
export type Credit = { title: string; detail: string };
export type Platform = { kind: 'instagram' | 'youtube'; handle: string; followers: number };
export type Preferences = {
  verifiedOnly: boolean;
  includeOnline: boolean;
  /** Show people further away when too few are within your distance. Missing means on. */
  expandWhenEmpty?: boolean;
};

export const profiles = pgTable(
  'profiles',
  {
    userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    headline: text('headline'),
    bio: text('bio').notNull().default(''),
    intention: text('intention').notNull(),
    townId: text('town_id').notNull(),
    radiusKm: smallint('radius_km').notNull(),
    openToOnline: boolean('open_to_online').notNull().default(false),
    roles: ids('roles'),
    lookingFor: ids('looking_for'),
    languages: ids('languages'),
    terms: ids('terms'),
    skills: ids('skills'),
    availability: ids('availability'),
    prompts: jsonb('prompts').$type<PromptAnswer[]>().notNull().default([]),
    credits: jsonb('credits').$type<Credit[]>().notNull().default([]),
    /** Private: never returned to other users. */
    preferences: jsonb('preferences').$type<Preferences>().notNull().default({ verifiedOnly: false, includeOnline: true }),
    /** Private: never returned to other users. */
    hiddenWords: text('hidden_words').array().notNull().default(sql`'{}'::text[]`),
    verificationTier: smallint('verification_tier').notNull().default(0),
    /** Cover first. Uploads are paths ('/v1/photos/<id>'); sample people have full web addresses. */
    photos: text('photos').array().notNull().default(sql`'{}'::text[]`),
    /** Set by the server, not by the profile form (no social links yet). */
    platforms: jsonb('platforms').$type<Platform[]>().notNull().default([]),
    completedCollabs: smallint('completed_collabs').notNull().default(0),
    responseRate: real('response_rate').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [
    check('profiles_radius_check', sql`${t.radiusKm} between 1 and 500`),
    check('profiles_tier_check', sql`${t.verificationTier} between 0 and 3`),
  ],
);

/**
 * Uploaded profile photos (JPEG). Deleted with the account.
 * shortcut: the pictures live in Postgres, move them to object storage behind a CDN before a public launch.
 */
export const photos = pgTable(
  'photos',
  {
    id: id(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    bytes: bytea('bytes').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('photos_user_idx').on(t.userId)],
);

/**
 * One row per (who swiped, on whom). A match is two 'like' rows facing each
 * other, so it is never stored separately and can't get out of step.
 */
export const swipes = pgTable(
  'swipes',
  {
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    targetId: uuid('target_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    action: text('action', { enum: ['like', 'pass'] }).notNull(),
    /** For likes: the part of the profile they liked, and an optional note. */
    section: text('section'),
    note: text('note'),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.targetId] }),
    index('swipes_target_idx').on(t.targetId, t.action),
    check('swipes_action_check', sql`${t.action} in ('like', 'pass')`),
    check('swipes_not_self_check', sql`${t.userId} <> ${t.targetId}`),
  ],
);
