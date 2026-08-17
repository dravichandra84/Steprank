import { PALETTES } from './palettes';

/**
 * Legacy static palette — the NIGHT palette, re-exported.
 *
 * Time-of-day theming lives in theme/palettes.ts and theme/ThemeContext.tsx.
 * This export stays so screens not yet converted to `useTheme()` keep
 * compiling and rendering; they simply stay dark. Converted screens must use
 * the hook instead, or they will not follow the clock.
 *
 * New code should not import this.
 */
export const colors = PALETTES.night;

/** Per-pillar gradient pairs, for hero surfaces and badge art. */
export const gradients = {
  move: ['#00F5A0', '#00D9FF'],
  sweat: ['#FF3D71', '#FF2E93'],
  fuel: ['#FFB443', '#FF8A3D'],
  reset: ['#9B7CFF', '#6C5CE7'],
  hype: ['#FF2E93', '#9B7CFF'],
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const typography = {
  display: { fontSize: 40, fontWeight: '900' as const, letterSpacing: -1.5 },
  h1: { fontSize: 30, fontWeight: '900' as const, letterSpacing: -0.8 },
  h2: { fontSize: 23, fontWeight: '800' as const, letterSpacing: -0.4 },
  h3: { fontSize: 17, fontWeight: '800' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyBold: { fontSize: 15, fontWeight: '700' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  captionBold: { fontSize: 13, fontWeight: '700' as const },
  tiny: { fontSize: 11, fontWeight: '700' as const },
  /** All-caps micro-label. Used for buzzwords and section eyebrows. */
  label: { fontSize: 10, fontWeight: '900' as const, letterSpacing: 1.4 },
};

/**
 * Buzzwords. One word per concept, used everywhere in place of clinical terms.
 * "Sleep consistency score" is a spreadsheet; "RESET" is something you post.
 */
export const words = {
  heart: 'HEART',
  soul: 'SOUL',
  mind: 'MIND',
  health: 'HEALTH',
  vigor: 'HEALTH',
  /** Legacy aliases. */
  move: 'HEART',
  sweat: 'HEART',
  fuel: 'SOUL',
  reset: 'MIND',
  pulse: 'HEALTH',
  /** The consistency multiplier. */
  heat: 'HEAT',
  session: 'WORKOUT',
} as const;
