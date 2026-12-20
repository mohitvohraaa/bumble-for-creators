/**
 * Taxonomy: the fixed vocabularies of the app (roles, languages, terms).
 *
 * Everything is stored as an ID, never as free text. Labels are only for
 * display, which is what lets us translate the UI and search across
 * scripts ("Indore" vs "इंदौर") later without touching stored data.
 */

/**
 * `label` is the person ("a videographer"), `craft` is what they make (tiles,
 * filters), `does` starts a sentence about them ("Shoots video, which you need").
 */
export const ROLES = {
  host: { label: 'Host', craft: 'Hosting', does: 'Hosts on camera' },
  videographer: { label: 'Videographer', craft: 'Video', does: 'Shoots video' },
  photographer: { label: 'Photographer', craft: 'Photo', does: 'Shoots photos' },
  editor: { label: 'Editor', craft: 'Editing', does: 'Edits video' },
  musician: { label: 'Musician', craft: 'Music', does: 'Makes music' },
  dancer: { label: 'Dancer', craft: 'Dance', does: 'Dances' },
  educator: { label: 'Educator', craft: 'Teaching', does: 'Teaches on camera' },
  food: { label: 'Food creator', craft: 'Food', does: 'Makes food videos' },
  fashion: { label: 'Fashion creator', craft: 'Fashion', does: 'Makes fashion videos' },
  fitness: { label: 'Fitness creator', craft: 'Fitness', does: 'Makes fitness videos' },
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
  paid: { label: 'Money' },
  barter: { label: 'Barter' },
  skillSwap: { label: 'Skill swap' },
} as const;

export type TermId = keyof typeof TERMS;
export const TERM_IDS = Object.keys(TERMS) as TermId[];

export const RADIUS_OPTIONS_KM = [10, 25, 50, 100] as const;

/** What someone is here for (Hinge-style "intentions"). */
export const INTENTIONS = {
  oneOff: { label: 'One-off collab' },
  series: { label: 'A regular partner' },
  learn: { label: 'Learning together' },
  gigs: { label: 'Paid gigs' },
} as const;

export type IntentionId = keyof typeof INTENTIONS;
export const INTENTION_IDS = Object.keys(INTENTIONS) as IntentionId[];

export const AVAILABILITY = {
  weekdays: { label: 'Weekdays' },
  weekends: { label: 'Weekends' },
  mornings: { label: 'Mornings' },
  evenings: { label: 'Evenings' },
} as const;

export type AvailabilityId = keyof typeof AVAILABILITY;
export const AVAILABILITY_IDS = Object.keys(AVAILABILITY) as AvailabilityId[];

/** Concrete skills and tools (Vampr-style "skills"). */
export const SKILLS = {
  capcut: { label: 'CapCut' },
  premiere: { label: 'Premiere Pro' },
  resolve: { label: 'DaVinci Resolve' },
  lightroom: { label: 'Lightroom' },
  dslr: { label: 'DSLR / mirrorless' },
  phoneFilm: { label: 'Phone filmmaking' },
  drone: { label: 'Drone' },
  gimbal: { label: 'Gimbal' },
  lighting: { label: 'Lighting' },
  sound: { label: 'Sound recording' },
  script: { label: 'Scriptwriting' },
  anchoring: { label: 'Anchoring' },
  choreo: { label: 'Choreography' },
  singing: { label: 'Singing' },
  guitar: { label: 'Guitar' },
  production: { label: 'Music production' },
  styling: { label: 'Styling' },
  makeup: { label: 'Makeup' },
  cooking: { label: 'Cooking on camera' },
  thumbnails: { label: 'Thumbnail design' },
} as const;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Profile prompts (Hinge / Bumble style). Users answer two of these. */
export const PROMPTS = {
  dreamCollab: { label: 'My dream collab is' },
  proudest: { label: "The piece I'm proudest of" },
  lookingFor: { label: "I'm looking for someone who" },
  shootDay: { label: 'My ideal shoot day' },
  gear: { label: 'My go-to gear is' },
  localSpot: { label: 'Best spot in town to shoot' },
  swap: { label: "Teach me ___ and I'll teach you ___" },
  pitch: { label: 'Pitch me an idea that' },
} as const;

export type PromptId = keyof typeof PROMPTS;
export const PROMPT_IDS = Object.keys(PROMPTS) as PromptId[];
