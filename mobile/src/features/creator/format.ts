/** Small display helpers shared by cards, profiles and chats. */
import { getPlace } from '@/domain/places';
import { AVAILABILITY, INTENTIONS, LANGUAGES, ROLES, TERMS } from '@/domain/taxonomy';
import type { Creator, MyProfile } from '@/domain/types';
import type { Match } from '@/matching/score';

export function firstName(name: string): string {
  return name.split(' ')[0];
}

/** "Videographer and editor" */
export function roleLine(creator: Pick<Creator, 'roles'>): string {
  const names = creator.roles.map((r, i) => (i ? ROLES[r].label.toLowerCase() : ROLES[r].label));
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '');
}

/** "in your town", "in Dewas", "in Bhopal, works online" */
export function whereLine(creator: Pick<Creator, 'townId'>, match?: Pick<Match, 'band' | 'remote'>): string {
  if (match?.band.id === 'same-town') return 'in your town';
  return `in ${townName(creator.townId)}${match?.remote ? ', works online' : ''}`;
}

export function townName(townId: string): string {
  return getPlace(townId).name;
}

/** 8400 → "8.4k" */
export function compactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export const describe = {
  intention: (c: Pick<Creator, 'intention'>) => INTENTIONS[c.intention].label,
  availability: (c: Pick<Creator, 'availability'>) => c.availability.map((a) => AVAILABILITY[a].label).join(', '),
  languages: (c: Pick<Creator, 'languages'>) => c.languages.map((l) => LANGUAGES[l].label).join(', '),
  terms: (c: Pick<Creator, 'terms'>) => c.terms.map((t) => TERMS[t].label).join(', '),
  roles: (c: Pick<Creator, 'roles'>) => c.roles.map((r) => ROLES[r].craft).join(', '),
  lookingFor: (c: Pick<Creator, 'lookingFor'>) => c.lookingFor.map((r) => ROLES[r].craft).join(', '),
};

/** Verification tiers in words (ADR: phone → social → selfie). */
export const VERIFICATION_LABELS = ['Not verified', 'Phone verified', 'Social linked', 'Selfie verified'] as const;

/** Your own profile, shaped like any other creator so it can be previewed as a card. */
export function profileAsCreator(me: MyProfile): Creator {
  return {
    id: 'me',
    name: me.name,
    roles: me.roles,
    lookingFor: me.lookingFor,
    townId: me.townId,
    languages: me.languages,
    terms: me.terms,
    openToOnline: me.openToOnline,
    intention: me.intention,
    availability: me.availability,
    bio: '',
    prompts: me.prompts,
    skills: me.skills,
    credits: me.credits,
    voice: me.voice,
    photos: me.photos,
    platforms: [],
    completedCollabs: 0,
    responseRate: 1,
    verificationTier: me.verificationTier ?? 0,
  };
}

/** "5 min", "3 hr", "2 days" */
export function timeAgo(at: number, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - at) / 60_000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr`;
  const days = Math.round(hours / 24);
  return days === 1 ? '1 day' : `${days} days`;
}
