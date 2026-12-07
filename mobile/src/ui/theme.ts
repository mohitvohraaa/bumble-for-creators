/**
 * Design tokens: the single source of truth for how the app looks.
 * Direction: dark and premium (reference: Inthecircle), with Velora's
 * saffron as the one accent colour.
 *
 * Rule for contributors: screens never hard-code a colour, size or spacing
 * value. Read it from here so a re-theme is a one-file change.
 */

export const colors = {
  bg: '#0B0A0F', // app background, near-black
  surface: '#15141B', // cards, sheets
  surfaceAlt: '#1F1D27', // chips, inputs, subtle fills
  surfaceRaised: '#29263A', // pressed states, raised elements
  ink: '#F4F2F8', // primary text
  inkMuted: '#A7A3B3', // secondary text
  inkSubtle: '#6F6B7B', // hints, placeholders
  line: '#2A2833', // borders and dividers
  accent: '#FF6A3D', // brand: saffron
  accentPressed: '#E5552A',
  accentSoft: 'rgba(255,106,61,0.16)',
  onAccent: '#FFFFFF',
  like: '#3DD68C', // swipe right / success
  likeSoft: 'rgba(61,214,140,0.16)',
  pass: '#FF5A6E', // swipe left / danger
  passSoft: 'rgba(255,90,110,0.16)',
  scrim: 'rgba(11,10,15,0.85)', // overlay behind sheets, gradient end on media
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/**
 * Type scale. System font on purpose: Android ships Noto for every Indian
 * script, so Hindi, Tamil or Bengali render without bundling font files.
 */
export const type = {
  hero: { fontSize: 32, lineHeight: 38, fontWeight: '800' },
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  quote: { fontSize: 22, lineHeight: 29, fontWeight: '700' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const;

export type TypeVariant = keyof typeof type;
