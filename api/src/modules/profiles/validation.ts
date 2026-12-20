/**
 * What a profile may contain. Every ID must exist in the shared vocabulary,
 * and every list and text field has a limit, so one bad client can't store
 * megabytes or junk that later breaks Discover.
 */
import { z } from 'zod';

import {
  AVAILABILITY_IDS,
  INTENTION_IDS,
  LANGUAGE_IDS,
  PLACES,
  PROMPT_IDS,
  ROLE_IDS,
  SKILL_IDS,
  TERM_IDS,
} from '../../vocab.ts';

const oneOf = (ids: readonly string[]) => z.enum(ids as [string, ...string[]]);
const uniqueList = <T extends z.ZodType<string>>(item: T, min: number, max: number) =>
  z
    .array(item)
    .min(min)
    .max(max)
    .refine((xs) => new Set(xs).size === xs.length, 'Duplicate items');

export const ProfileFields = z.strictObject({
  name: z.string().trim().min(2).max(40),
  headline: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(500).optional(),
  roles: uniqueList(oneOf(ROLE_IDS), 1, 5),
  lookingFor: uniqueList(oneOf(ROLE_IDS), 1, ROLE_IDS.length),
  townId: oneOf(PLACES.map((p) => p.id)),
  radiusKm: z.number().int().min(1).max(500),
  languages: uniqueList(oneOf(LANGUAGE_IDS), 1, LANGUAGE_IDS.length),
  terms: uniqueList(oneOf(TERM_IDS), 0, TERM_IDS.length),
  openToOnline: z.boolean(),
  intention: oneOf(INTENTION_IDS),
  availability: uniqueList(oneOf(AVAILABILITY_IDS), 0, AVAILABILITY_IDS.length),
  skills: uniqueList(oneOf(SKILL_IDS), 0, 20),
  credits: z
    .array(z.strictObject({ title: z.string().trim().min(1).max(60), detail: z.string().trim().max(60) }))
    .max(10),
  prompts: z
    .array(z.strictObject({ promptId: oneOf(PROMPT_IDS), answer: z.string().trim().min(1).max(150) }))
    .max(3)
    .refine((ps) => new Set(ps.map((p) => p.promptId)).size === ps.length, 'Each prompt only once'),
  preferences: z.strictObject({ verifiedOnly: z.boolean(), includeOnline: z.boolean(), expandWhenEmpty: z.boolean().optional() }),
  hiddenWords: uniqueList(z.string().trim().min(1).max(30), 0, 50),
  /** Paths returned by POST /v1/me/photos, cover first. */
  photos: uniqueList(z.string().regex(/^\/v1\/photos\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/), 0, 6).optional(),
});

/** PUT: the whole profile, plus the 18+ confirmation (ADR-005). */
export const PutProfileBody = ProfileFields.extend({ adultConfirmed: z.literal(true) });

/** PATCH: any subset of fields; each given field replaces the stored one. */
export const PatchProfileBody = ProfileFields.partial().refine((p) => Object.keys(p).length > 0, 'Nothing to update');

export type ProfileInput = z.infer<typeof ProfileFields>;
