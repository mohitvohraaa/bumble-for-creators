import type { LanguageId, RoleId, TermId } from './taxonomy';

export type Platform = {
  kind: 'instagram' | 'youtube';
  handle: string;
  followers: number;
};

/** Another creator, as Discover sees them. */
export type Creator = {
  id: string;
  name: string;
  roles: RoleId[];
  lookingFor: RoleId[];
  townId: string;
  languages: LanguageId[];
  terms: TermId[];
  openToOnline: boolean;
  bio: string;
  platforms: Platform[];
  /** Reputation signals: facts, not star ratings. */
  completedCollabs: number;
  responseRate: number; // 0..1
  verificationTier: 0 | 1 | 2 | 3; // 1 phone · 2 social linked · 3 selfie liveness
};

/** The signed-in user's own preferences, set during onboarding. */
export type Seeker = {
  name: string;
  roles: RoleId[];
  lookingFor: RoleId[];
  townId: string;
  radiusKm: number;
  languages: LanguageId[];
  terms: TermId[];
  openToOnline: boolean;
};
