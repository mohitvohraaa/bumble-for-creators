import type {
  AvailabilityId,
  IntentionId,
  LanguageId,
  PromptId,
  RoleId,
  SkillId,
  TermId,
} from './taxonomy';

export type Platform = {
  kind: 'instagram' | 'youtube';
  handle: string;
  followers: number;
};

export type PromptAnswer = { promptId: PromptId; answer: string };

/** A piece of past work (Vampr-style "credits"). */
export type Credit = { title: string; detail: string };

/** A short video on the profile. Sample data uses small public test clips. */
export type Reel = { url: string; title: string };

/**
 * A creator who liked you first: shows up in your "wants to work with you" inbox.
 * `section` is the part of the profile they liked, as a short phrase that
 * reads after "Liked your…": "reel", "credits", "“My dream collab is…”".
 */
export type IncomingLike = { section: string; note?: string };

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
  intention: IntentionId;
  availability: AvailabilityId[];
  bio: string;
  prompts: PromptAnswer[];
  skills: SkillId[];
  credits: Credit[];
  /** One line under the name, like a byline: what they are known for. */
  headline?: string;
  /** Profile photos, first one is the cover. */
  photos?: string[];
  reel?: Reel;
  /** Local file of a recorded voice prompt (only your own profile has one today). */
  voice?: { promptId: PromptId; uri: string; seconds: number };
  platforms: Platform[];
  /** Reputation signals: facts, not star ratings. */
  completedCollabs: number;
  responseRate: number; // 0..1
  verificationTier: 0 | 1 | 2 | 3; // 1 phone · 2 social linked · 3 selfie liveness
  likesYou?: IncomingLike;
};

/**
 * What the matching engine needs to know about you. Kept deliberately
 * small so the engine can move to the server without the rest of the profile.
 */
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

/** Your full profile: matching inputs plus everything shown on your card. */
export type MyProfile = Seeker & {
  intention: IntentionId;
  availability: AvailabilityId[];
  skills: SkillId[];
  credits: Credit[];
  prompts: PromptAnswer[];
  /** Uploaded photos, first one is the cover. */
  photos: string[];
  voice?: { promptId: PromptId; uri: string; seconds: number };
  /** Only for checking it's you. Never shown to others. */
  selfie?: { uri: string; status: 'pending' };
  /** expandWhenEmpty: show people further away when too few are within your distance. Missing means on. */
  preferences: { verifiedOnly: boolean; includeOnline: boolean; expandWhenEmpty?: boolean };
  hiddenWords: string[];
  /** Set by the server, never sent to it. */
  verificationTier?: Creator['verificationTier'];
};
