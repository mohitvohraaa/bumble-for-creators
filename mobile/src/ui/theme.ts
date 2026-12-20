/**
 * Design tokens: the single source of truth for how the app looks.
 *
 * Direction ("Peacock"): deep peacock green with mango yellow on white.
 * Green is for your own actions and your messages, mango is for meeting
 * people (Connect, badges, "your turn"). Photos carry the rest.
 *
 * Type is Anek, made in India, with Latin and Devanagari in one family.
 * Phones fall back to their own font for Gujarati and Urdu.
 *
 * Rule for contributors: screens never hard-code a colour, size or spacing
 * value. Read it from here so a re-theme is a one-file change.
 */
import type { TextStyle } from 'react-native';

export const colors = {
  bg: '#FFFFFF',
  soft: '#F3F8F6', // cards, inputs, round buttons
  tint: '#E4F2ED', // highlighted cards, progress track
  line: '#D7E5E0', // outlines and dividers
  ink: '#0B211C',
  inkMuted: '#566B65',
  accent: '#00574B', // peacock: buttons, selected, your messages, full green screens
  onAccent: '#FFFFFF',
  pop: '#FFB724', // mango: Connect, badges, highlights
  onPop: '#2A1B00',
  bubble: '#EFF1F2', // messages from others
  verified: '#2E7BFF',
  danger: '#B3261E',
  off: '#C9CED1', // a switch that is off
  onPhoto: '#FFFFFF',
  photoShade: 'rgba(0,0,0,0.8)', // under text on a photo
  scrim: 'rgba(11,33,28,0.55)', // behind sheets
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 12, md: 20, lg: 28, xl: 34, pill: 999 } as const;

/** One font file per weight: use these, not `fontWeight`, or Android fakes the bold. Loaded in src/app/_layout.tsx. */
export const font = {
  regular: 'AnekDevanagari_400Regular',
  medium: 'AnekDevanagari_500Medium',
  semibold: 'AnekDevanagari_600SemiBold',
  bold: 'AnekDevanagari_700Bold',
  gujarati: 'AnekGujarati_700Bold',
} as const;

export const type = {
  poster: { fontSize: 38, lineHeight: 41, letterSpacing: -0.8, fontFamily: font.bold },
  ask: { fontSize: 33, lineHeight: 37, letterSpacing: -0.6, fontFamily: font.bold },
  answer: { fontSize: 27, lineHeight: 32, letterSpacing: -0.4, fontFamily: font.bold },
  title: { fontSize: 23, lineHeight: 28, letterSpacing: -0.2, fontFamily: font.bold },
  heading: { fontSize: 19, lineHeight: 24, fontFamily: font.bold },
  body: { fontSize: 17, lineHeight: 23, fontFamily: font.regular },
  bodyStrong: { fontSize: 17, lineHeight: 23, fontFamily: font.semibold },
  caption: { fontSize: 15, lineHeight: 20, fontFamily: font.regular },
  micro: { fontSize: 13, lineHeight: 17, fontFamily: font.semibold },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Spring presets so motion feels the same everywhere. */
export const springs = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  settle: { damping: 16, stiffness: 180 },
} as const;
