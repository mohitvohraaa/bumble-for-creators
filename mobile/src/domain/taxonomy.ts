/**
 * Taxonomy: the fixed vocabularies of the app (roles, languages, terms).
 *
 * Everything is stored as an ID, never as free text. Labels are only for
 * display, which is what lets us translate the UI and search across
 * scripts ("Indore" vs "इंदौर") later without touching stored data.
 */

export const ROLES = {
  host: { label: 'Host / Anchor', short: 'Host', color: '#E2552F' },
  videographer: { label: 'Videographer', short: 'Videographer', color: '#2F6FE2' },
  photographer: { label: 'Photographer', short: 'Photographer', color: '#7A4FD6' },
  editor: { label: 'Video Editor', short: 'Editor', color: '#0F8A7E' },
  musician: { label: 'Musician', short: 'Musician', color: '#C2337A' },
  dancer: { label: 'Dancer', short: 'Dancer', color: '#D9861A' },
  educator: { label: 'Educator', short: 'Educator', color: '#3C7A2E' },
  food: { label: 'Food Creator', short: 'Food', color: '#B5482A' },
  fashion: { label: 'Fashion Creator', short: 'Fashion', color: '#A13D8F' },
  fitness: { label: 'Fitness Creator', short: 'Fitness', color: '#1C7FA6' },
} as const;

export type RoleId = keyof typeof ROLES;
export const ROLE_IDS = Object.keys(ROLES) as RoleId[];

/** Labels in each language's own script; that is what users recognise. */
export const LANGUAGES = {
  hi: { label: 'हिन्दी', english: 'Hindi' },
  en: { label: 'English', english: 'English' },
  malvi: { label: 'मालवी', english: 'Malvi' },
  mr: { label: 'मराठी', english: 'Marathi' },
  gu: { label: 'ગુજરાતી', english: 'Gujarati' },
  ur: { label: 'اردو', english: 'Urdu' },
} as const;

export type LanguageId = keyof typeof LANGUAGES;
export const LANGUAGE_IDS = Object.keys(LANGUAGES) as LanguageId[];

export const TERMS = {
  paid: { label: 'Paid' },
  barter: { label: 'Barter' },
  skillSwap: { label: 'Skill swap' },
} as const;

export type TermId = keyof typeof TERMS;
export const TERM_IDS = Object.keys(TERMS) as TermId[];

export const RADIUS_OPTIONS_KM = [10, 25, 50, 100] as const;
