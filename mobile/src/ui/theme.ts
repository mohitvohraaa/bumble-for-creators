/**
 * Design tokens: the single source of truth for how the app looks.
 *
 * Direction ("Circle"), taken from the apps you picked as references:
 * - Inthecircle sets the look: a black canvas, photo-first cards with a dark
 *   fade for the text, purple for your own actions (filters, send, post),
 *   green for "this is a good match" and the Connect button.
 * - Vampr adds the headline ribbon on cards and the skills and credits.
 * - Hinge adds big prompt answers and a heart on every likeable section.
 * - Bumble adds scrolling inside the card.
 *
 * The photos carry the colour. The interface stays black, grey and white,
 * with purple and green used only where they mean something.
 *
 * Type is the system font (SF Pro on iPhone, Roboto on Android) in heavy
 * weights for names and titles, so every Indian script renders too.
 *
 * Rule for contributors: screens never hard-code a colour, size or spacing
 * value. Read it from here so a re-theme is a one-file change.
 */

export const colors = {
  bg: '#000000',
  surface: '#141416', // cards
  surfaceAlt: '#1E1E21', // chips, inputs, round buttons
  surfaceRaised: '#2A2A2E', // selected, pressed
  line: 'rgba(255,255,255,0.08)', // hairlines and card borders
  ink: '#FFFFFF',
  inkMuted: '#A1A1A8',
  inkSubtle: '#6C6C74',
  accent: '#7C5CFF', // your actions: purple
  accentPressed: '#6845F5',
  accentSoft: 'rgba(124,92,255,0.18)',
  onAccent: '#FFFFFF',
  like: '#2FCB86', // match and Connect: green
  likeSoft: 'rgba(47,203,134,0.18)',
  undo: '#F5A524', // undo: amber
  pass: '#FF4D67',
  passSoft: 'rgba(255,77,103,0.16)',
  scrim: 'rgba(0,0,0,0.72)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Type scale, system font only. */
export const type = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.6 },
  hero: { fontSize: 28, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: -0.3 },
  quote: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const;

export type TypeVariant = keyof typeof type;

/** Spring presets so motion feels the same everywhere. */
export const springs = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  settle: { damping: 16, stiffness: 180 },
  snappy: { damping: 22, stiffness: 300 },
} as const;

/** Tab screens draw under the floating tab bar; leave this much room at the bottom. */
export const TAB_BAR_CLEARANCE = 92;
