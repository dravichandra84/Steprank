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

/** Loaded in App.tsx via expo-font. Matches Stitch Kinetic Neon. */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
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
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const typography = {
  display: {
    fontFamily: fonts.extraBold,
    fontSize: 40,
    fontWeight: '800' as const,
    letterSpacing: -1.2,
  },
  h1: {
    fontFamily: fonts.extraBold,
    fontSize: 28,
    fontWeight: '800' as const,
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: fonts.extraBold,
    fontSize: 24,
    fontWeight: '800' as const,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: fonts.bold,
    fontSize: 17,
    fontWeight: '700' as const,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 16,
    fontWeight: '400' as const,
  },
  bodyBold: {
    fontFamily: fonts.bold,
    fontSize: 16,
    fontWeight: '700' as const,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: '400' as const,
  },
  captionBold: {
    fontFamily: fonts.bold,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  tiny: {
    fontFamily: fonts.bold,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  /** All-caps micro-label. Used for buzzwords and section eyebrows. */
  label: {
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 1.2,
  },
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
