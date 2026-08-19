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
 * The pillars are TERRACOTTA · MARIGOLD · INDIGO, and that is not a taste
 * decision. Soul used to be green, and green against Heart's red is the one
 * axis that red–green colour blindness destroys: measured with CIEDE2000 on
 * a Viénot-simulated image, Heart and Soul sat 12.1 ΔE apart under
 * deuteranopia and 9.9 in the light palette — visually a single colour for
 * roughly 8% of men, on bars and dots where colour is the ONLY thing saying
 * which pillar a row belongs to. Red–amber–blue is the axis dichromats keep.
 *
 * Everything else follows from wanting the app to look like what it is. The
 * backgrounds are warm charcoal and warm cream rather than the old blue-violet
 * near-black, which read as a trading app. `health` is the single brand jade
 * and `primary` is the same colour, because the app has one currency and
 * should look like it.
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

/** Warm charcoal. Low glare, for winding down. */
const NIGHT: Palette = {
  name: 'night',
  isLight: false,

  bg: '#12100E',
  surface: '#1B1815',
  surfaceRaised: '#26221E',
  surfaceHigh: '#322D28',
  border: '#3A342E',

  heart: '#F5442A',
  soul: '#FFD65C',
  soulInk: '#FFD65C',
  mind: '#5F6DFF',
  health: '#2BE0A0',

  primary: '#2BE0A0',
  primaryDim: '#17966B',
  accent: '#FFA83D',
  electric: '#00E1FF',
  hype: '#E97BFF',
  danger: '#FF2986',

  text: '#F5F1EA',
  textDim: '#B0A79C',
  textFaint: '#7A7168',

  gold: '#FFDC5C',
  silver: '#DCD8D0',
  bronze: '#E8A468',

  promotion: '#2BE0A0',
  demotion: '#B0A79C',
  neutral: '#3A342E',

  move: '#F5442A',
  sweat: '#F5442A',
  fuel: '#FFD65C',
  reset: '#5F6DFF',
  vigor: '#2BE0A0',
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

  bg: '#F7F4EF',
  surface: '#FFFFFF',
  surfaceRaised: '#F1EDE5',
  surfaceHigh: '#E7E1D6',
  border: '#DFD8CB',

  heart: '#E8194F',
  soul: '#E89A00',
  soulInk: '#7E6100',
  mind: '#1D4ED8',
  health: '#00875E',

  primary: '#00875E',
  primaryDim: '#00694A',
  accent: '#C46A00',
  electric: '#0098C2',
  hype: '#C011B4',
  danger: '#8F1452',

  text: '#17140F',
  textDim: '#5A5348',
  textFaint: '#8A8276',

  gold: '#AF8000',
  silver: '#7C8391',
  bronze: '#B06B2F',

  promotion: '#00875E',
  demotion: '#5A5348',
  neutral: '#DFD8CB',

  move: '#E8194F',
  sweat: '#E8194F',
  fuel: '#E89A00',
  reset: '#1D4ED8',
  vigor: '#00875E',
};

/** Golden hour. Warm and mid-contrast — the bridge, not a third identity. */
const DUSK: Palette = {
  name: 'dusk',
  isLight: false,

  bg: '#1A1512',
  surface: '#241E1A',
  surfaceRaised: '#2F2823',
  surfaceHigh: '#3B322B',
  border: '#453A32',

  heart: '#F85B3C',
  soul: '#FFDC7A',
  soulInk: '#FFDC7A',
  mind: '#7885FF',
  health: '#3AE6AC',

  primary: '#3AE6AC',
  primaryDim: '#23A87C',
  accent: '#FFB74D',
  electric: '#0AE2FF',
  hype: '#EE8AFF',
  danger: '#FF338B',

  text: '#FBF3E8',
  textDim: '#BCB0A2',
  textFaint: '#857A6E',

  gold: '#FFE07A',
  silver: '#E2DCD2',
  bronze: '#EFA97A',

  promotion: '#3AE6AC',
  demotion: '#BCB0A2',
  neutral: '#453A32',

  move: '#F85B3C',
  sweat: '#F85B3C',
  fuel: '#FFDC7A',
  reset: '#7885FF',
  vigor: '#3AE6AC',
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
