/**
 * Design tokens: the single source of truth for how the app looks.
 * Screens and components never hard-code a colour, size or spacing value;
 * they read it from here, so a rebrand is a one-file change.
 */

export const colors = {
  bg: '#FAF7F2', // warm off-white page background
  surface: '#FFFFFF', // cards, sheets
  surfaceAlt: '#F2EDE5', // chips, inputs, subtle fills
  ink: '#17151C', // primary text
  inkMuted: '#6A6572', // secondary text
  inkSubtle: '#9A95A0', // hints, placeholders
  line: '#E7E1D8', // borders and dividers
  accent: '#E2552F', // brand: saffron-coral
  accentPressed: '#C4441F',
  accentSoft: '#FCE7DF',
  onAccent: '#FFFFFF',
  success: '#1E7F5C',
  successSoft: '#DDF2E8',
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

/**
 * Type scale. We use the system font on purpose: Android ships Noto for
 * every Indian script, so Hindi, Tamil or Bengali render without bundling fonts.
 */
export const type = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const;

export type TypeVariant = keyof typeof type;

/** Soft card shadow that works on iOS, Android (elevation) and web. */
export const shadow = {
  shadowColor: '#2B1D10',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;
