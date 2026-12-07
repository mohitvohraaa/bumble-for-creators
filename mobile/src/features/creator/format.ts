/** Small display helpers shared by cards, profiles and chats. */
import { getPlace } from '@/domain/places';
import { AVAILABILITY, INTENTIONS, LANGUAGES, ROLES, TERMS } from '@/domain/taxonomy';
import type { Creator, MyProfile } from '@/domain/types';

export function firstName(name: string): string {
  return name.split(' ')[0];
}

/** "Videographer · Editor" */
export function roleLine(creator: Pick<Creator, 'roles'>): string {
  return creator.roles.map((r) => ROLES[r].short).join(' · ');
}

export function roleColor(creator: Pick<Creator, 'roles'>): string {
  return ROLES[creator.roles[0]].color;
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
  languages: (c: Pick<Creator, 'languages'>) => c.languages.map((l) => LANGUAGES[l].label).join(' · '),
  terms: (c: Pick<Creator, 'terms'>) => c.terms.map((t) => TERMS[t].label).join(', '),
  lookingFor: (c: Pick<Creator, 'lookingFor'>) => c.lookingFor.map((r) => ROLES[r].short).join(', '),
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
    platforms: [],
    completedCollabs: 0,
    responseRate: 1,
    // Nothing is verified yet: there's no login, and the selfie is only "pending".
    verificationTier: 0,
  };
}

/** "5m", "3h", "2d" */
export function timeAgo(at: number, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - at) / 60_000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}
