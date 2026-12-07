/**
 * Design tokens: the single source of truth for how the app looks.
 *
 * Direction ("Viewfinder"):
 * - The app is the monitor of a cinema camera. Profiles are framed like a
 *   shot (corner brackets), the match % sits on a lens focus ring.
 * - Surfaces are lit glass slabs in a 3D stack. There is ONE light setup
 *   everywhere: a warm key light from the top-left (vermilion) and a cool
 *   rim light from the bottom-right (indigo). Top edges catch the light,
 *   bottom edges fall into shadow.
 * - Type: Syne for names, titles and big numbers; the system font for
 *   body text so every Indian script renders.
 *
 * Rule for contributors: screens never hard-code a colour, size or spacing
 * value. Read it from here so a re-theme is a one-file change.
 */

export const colors = {
  bg: '#08090B', // graphite night
  surface: '#111217', // glass slab
  surfaceAlt: '#181920', // inputs, chips
  surfaceRaised: '#22232C', // pressed, selected
  line: '#22232B', // hairlines
  edgeLight: 'rgba(255,255,255,0.13)', // top edge catching the key light
  edgeDark: 'rgba(0,0,0,0.6)', // bottom edge in shadow
  ink: '#F3F1EC',
  inkMuted: '#A09EA7',
  inkSubtle: '#686671',
  accent: '#FF5B2E', // key light: vermilion
  accentPressed: '#E8481C',
  accentSoft: 'rgba(255,91,46,0.15)',
  onAccent: '#FFFFFF',
  rim: '#7D89FF', // rim light: indigo
  rimSoft: 'rgba(125,137,255,0.14)',
  like: '#46E09A',
  likeSoft: 'rgba(70,224,154,0.15)',
  pass: '#FF4D6A',
  passSoft: 'rgba(255,77,106,0.15)',
  scrim: 'rgba(5,6,8,0.8)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 } as const;

/** Font family names as loaded in src/app/_layout.tsx. */
export const fonts = {
  display: 'Syne_800ExtraBold',
  displayBold: 'Syne_700Bold',
  displayMedium: 'Syne_600SemiBold',
} as const;

/**
 * Type scale. Display sizes use Syne (fontFamily carries the weight, so no
 * fontWeight there: Android ignores custom fonts when both are set).
 */
export const type = {
  hero: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.6 },
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.5 },
  title: { fontFamily: fonts.displayBold, fontSize: 21, lineHeight: 26, letterSpacing: -0.3 },
  heading: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  quote: { fontFamily: fonts.displayBold, fontSize: 21, lineHeight: 27, letterSpacing: -0.2 },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 12, lineHeight: 15, fontWeight: '600' },
} as const;

export type TypeVariant = keyof typeof type;

/** Spring presets so motion feels the same everywhere. */
export const springs = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  settle: { damping: 16, stiffness: 180 },
  snappy: { damping: 22, stiffness: 300 },
} as const;

/** Tab screens draw under the floating tab bar; leave this much room at the bottom. */
export const TAB_BAR_CLEARANCE = 96;
