/**
 * Three palettes, chosen by the clock.
 *
 * ── WHY THE APP CHANGES COLOUR THROUGH THE DAY ────────────────────────────
 * A health app is opened at 7am to decide whether to go out, and at 11pm to
 * see how the day went. Those are different moods and different lighting.
 * A permanently dark app looks wrong in daylight — it reads as a nightclub
 * rather than something you'd take on a morning walk — and a permanently
 * bright one is glaring at bedtime, which is a poor thing to hand someone
 * whose sleep you are trying to improve.
 *
 *   DAY    06:00–16:59   bright, high-contrast, outdoor-readable
 *   DUSK   17:00–20:59   warm, dimmer, the golden-hour walk
 *   NIGHT  21:00–05:59   dark, low glare, wind-down
 *
 * ── WHY THESE COLOURS ─────────────────────────────────────────────────────
 * Visual language is Kinetic Neon (Stitch / FitQuest): midnight navy, cyber
 * lime for Health Points, electric violet for brand actions, radical pink
 * for Heart. Soul stays marigold, not lime — lime is already `primary`, and
 * green-vs-red is the axis deuteranopia collapses. Heart (pink) · Soul
 * (gold) · Mind (violet) is the axis dichromats keep.
 *
 * `health` and `primary` are the same cyber-lime, because the app has one
 * currency and should look like it. Daylight is the same hues, darkened so
 * they still clear contrast on cream.
 *
 * ── RULES, AND HOW THEY ARE ENFORCED ──────────────────────────────────────
 * `npm run palette` asserts all of this. Run it after touching any value here.
 *
 *   · every foreground clears WCAG AA (4.5:1) against BOTH `surface` and `bg`
 *     — `textFaint` is a micro-label and is held to 3:1
 *   · heart / soul / mind stay ≥ 20 ΔE apart under normal vision AND under
 *     simulated deuteranopia and protanopia
 *   · `danger` is never `heart` — they were the same hex, so the colour for
 *     "you moved today" was the colour for "something went wrong"
 *   · `demotion` is `textDim`, never a red. A tier drop is not an error; this
 *     is the same rule the app already applies to rest days.
 *
 * The rule the script cannot enforce, and which matters most:
 * **colour is never the only signal.** Anything drawn in a pillar colour also
 * carries its glyph or its label — `POINTS[kind].icon` already gives ❤️ 🧠 🍽️.
 * Four simultaneous colour-coded categories cannot be made reliably
 * distinguishable by colour alone inside the AA band; the maths does not allow
 * it, so the glyph is the actual fix and the palette is the margin.
 *
 * `electric` and `hype` look decorative and are not: with `primary`, `mind`
 * and `gold` they are the five steps of the badge rarity ladder, and BadgeGrid
 * draws that ladder with no rarity label in the cell. Collapsing them would
 * make Regular and Rare the same colour. The script checks the ladder.
 * ──────────────────────────────────────────────────────────────────────────
 */

import type { Pillar } from '../types';

export type PaletteName = 'day' | 'dusk' | 'night';

export interface Palette {
  name: PaletteName;
  /** True when this is a light-background palette — for status bar and shadows. */
  isLight: boolean;

  bg: string;
  surface: string;
  surfaceRaised: string;
  surfaceHigh: string;
  border: string;

  heart: string;
  /**
   * VIVID. Rings, bar fills, borders, large numerals.
   *
   * Yellow is the one hue that cannot be both bright and text-legible on a
   * white card: the WCAG 3:1 floor caps ANY hue at about 0.27 relative
   * luminance, and a yellow that dark is a gold-brown. Two attempts at a single
   * token produced mud, because the floor — not the hue — was the constraint.
   *
   * So Soul is the one pillar with two values. This one is chosen to look like
   * what it is; `soulInk` is the one small text uses.
   */
  soul: string;
  /**
   * Text-safe Soul, >= 4.5:1. Use for small numerals and labels via
   * `pillarInk()`; never for a ring or a fill, which should be the vivid one.
   * On the dark palettes it is simply the same value — the problem is specific
   * to yellow on white.
   */
  soulInk: string;
  mind: string;
  health: string;

  primary: string;
  primaryDim: string;
  accent: string;
  /** Secondary accent. Also the REGULAR step of the badge rarity ladder. */
  electric: string;
  /** Highlight. Also the EPIC step of the badge rarity ladder. */
  hype: string;
  /** Destructive actions only. Never `heart`. */
  danger: string;

  text: string;
  textDim: string;
  textFaint: string;

  gold: string;
  silver: string;
  bronze: string;

  promotion: string;
  demotion: string;
  neutral: string;

  /** Legacy aliases kept so older screens keep compiling. */
  move: string;
  sweat: string;
  fuel: string;
  reset: string;
  vigor: string;
}

/** Midnight navy + neon. Default after dark, and the Kinetic Neon look. */
const NIGHT: Palette = {
  name: 'night',
  isLight: false,

  bg: '#0B0E14',
  surface: '#161B2E',
  surfaceRaised: '#211E27',
  surfaceHigh: '#2C2832',
  border: '#494454',

  heart: '#FF3D2A',
  soul: '#FFD65C',
  soulInk: '#FFD65C',
  mind: '#7B8CFF',
  health: '#C8FF00',

  primary: '#C8FF00',
  primaryDim: '#9BC400',
  accent: '#8B5CF6',
  electric: '#5EE7FF',
  hype: '#FF3DCC',
  danger: '#FF6B9A',

  text: '#E7E0ED',
  textDim: '#CBC3D7',
  textFaint: '#958EA0',

  gold: '#FFB020',
  silver: '#DCD8D0',
  bronze: '#E8A468',

  promotion: '#C8FF00',
  demotion: '#CBC3D7',
  neutral: '#37333D',

  move: '#FF3D2A',
  sweat: '#FF3D2A',
  fuel: '#FFD65C',
  reset: '#7B8CFF',
  vigor: '#C8FF00',
};

/**
 * Daylight. Every colour is a darker, denser version of the same hue, because
 * a value that reads well on warm charcoal fails badly on cream. This is the
 * tightest of the three: on a light ground every colour must be dark, which
 * compresses the range available to separate terracotta from marigold.
 */
const DAY: Palette = {
  name: 'day',
  isLight: true,

  bg: '#F4F1FA',
  surface: '#FFFFFF',
  surfaceRaised: '#EDE8F5',
  surfaceHigh: '#E0E2E7',
  border: '#C3C5D7',

  heart: '#E8194F',
  soul: '#E89A00',
  soulInk: '#7E6100',
  mind: '#1D4ED8',
  health: '#3C4D00',

  primary: '#3C4D00',
  primaryDim: '#283500',
  accent: '#5516BE',
  electric: '#007A94',
  hype: '#C011B4',
  danger: '#8F1452',

  text: '#181C20',
  textDim: '#434655',
  textFaint: '#737686',

  gold: '#AF8000',
  silver: '#7C8391',
  bronze: '#B06B2F',

  promotion: '#3C4D00',
  demotion: '#434655',
  neutral: '#E0E2E7',

  move: '#E8194F',
  sweat: '#E8194F',
  fuel: '#E89A00',
  reset: '#1D4ED8',
  vigor: '#3C4D00',
};

/** Golden hour. Warm and mid-contrast — the bridge, not a third identity. */
const DUSK: Palette = {
  name: 'dusk',
  isLight: false,

  bg: '#15121B',
  surface: '#1D1A23',
  surfaceRaised: '#211E27',
  surfaceHigh: '#2C2832',
  border: '#494454',

  heart: '#FF4A32',
  soul: '#FFDC7A',
  soulInk: '#FFDC7A',
  mind: '#8A98FF',
  health: '#D4FF2A',

  primary: '#D4FF2A',
  primaryDim: '#ABD600',
  accent: '#A078FF',
  electric: '#7AEEFF',
  hype: '#FF5AD6',
  danger: '#D0246A',

  text: '#E7E0ED',
  textDim: '#CBC3D7',
  textFaint: '#958EA0',

  gold: '#FFB84D',
  silver: '#E2DCD2',
  bronze: '#EFA97A',

  promotion: '#D4FF2A',
  demotion: '#CBC3D7',
  neutral: '#37333D',

  move: '#FF4A32',
  sweat: '#FF4A32',
  fuel: '#FFDC7A',
  reset: '#8A98FF',
  vigor: '#D4FF2A',
};

export const PALETTES: Record<PaletteName, Palette> = {
  day: DAY,
  dusk: DUSK,
  night: NIGHT,
};

export function paletteNameForHour(hour: number): PaletteName {
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'dusk';
  return 'night';
}

export function paletteForHour(hour: number): Palette {
  return PALETTES[paletteNameForHour(hour)];
}

/** Plain-language label, for the settings toggle. */
export const PALETTE_LABELS: Record<PaletteName, string> = {
  day: '☀️ Daylight',
  dusk: '🌇 Golden hour',
  night: '🌙 Night',
};


/**
 * The colour small text should use for a pillar.
 *
 * Only Soul differs: see the note on `soulInk`. Rings, fills and large numbers
 * take the vivid `p[kind]` directly — this is exclusively for text small enough
 * that WCAG 1.4.3's 4.5:1 applies.
 */
export function pillarInk(kind: Pillar, p: Palette): string {
  return kind === 'soul' ? p.soulInk : p[kind];
}
