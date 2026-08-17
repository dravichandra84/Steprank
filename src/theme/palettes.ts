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
 * The pillar colours shift with the palette rather than staying fixed. The
 * saturated neons that look great on near-black fail contrast badly on white,
 * so the light palette uses darker, denser versions of the same hues — same
 * identity, readable in sunlight.
 * ──────────────────────────────────────────────────────────────────────────
 */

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
  soul: string;
  mind: string;
  health: string;

  primary: string;
  primaryDim: string;
  accent: string;
  electric: string;
  hype: string;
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

const NIGHT: Palette = {
  name: 'night',
  isLight: false,

  bg: '#0A0A12',
  surface: '#14141F',
  surfaceRaised: '#1E1E2D',
  surfaceHigh: '#282838',
  border: '#2A2A3C',

  heart: '#FF3D71',
  soul: '#4ADE80',
  mind: '#9B7CFF',
  health: '#FFC93D',

  primary: '#00F5A0',
  primaryDim: '#0A9E6B',
  accent: '#FFB443',
  electric: '#00D9FF',
  hype: '#FF2E93',
  danger: '#FF3D71',

  text: '#FFFFFF',
  textDim: '#A0A0B8',
  textFaint: '#63637A',

  gold: '#FFD43B',
  silver: '#C7CCD6',
  bronze: '#E08A4A',

  promotion: '#00F5A0',
  demotion: '#FF3D71',
  neutral: '#2A2A3C',

  move: '#FF3D71',
  sweat: '#FF3D71',
  fuel: '#4ADE80',
  reset: '#9B7CFF',
  vigor: '#FFC93D',
};

/**
 * Daylight. Colours are darkened versions of the night hues so they still hit
 * readable contrast on a white card — a #FF3D71 label on white is roughly 3:1,
 * which fails; #D81E56 clears 4.5:1 and still reads as the same pink.
 */
const DAY: Palette = {
  name: 'day',
  isLight: true,

  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceRaised: '#EFF1F6',
  surfaceHigh: '#E4E7EF',
  border: '#DDE1EA',

  heart: '#D81E56',
  soul: '#12924C',
  mind: '#6D4FD8',
  health: '#B57A00',

  primary: '#00A56C',
  primaryDim: '#007A50',
  accent: '#C97A00',
  electric: '#0090B8',
  hype: '#D6197A',
  danger: '#D81E56',

  text: '#0C0D14',
  textDim: '#4E5464',
  textFaint: '#7C8496',

  gold: '#C79A00',
  silver: '#7E8694',
  bronze: '#A9662F',

  promotion: '#00A56C',
  demotion: '#D81E56',
  neutral: '#DDE1EA',

  move: '#D81E56',
  sweat: '#D81E56',
  fuel: '#12924C',
  reset: '#6D4FD8',
  vigor: '#B57A00',
};

/** Golden hour. Warm and mid-contrast — the bridge, not a third identity. */
const DUSK: Palette = {
  name: 'dusk',
  isLight: false,

  bg: '#161320',
  surface: '#211C2E',
  surfaceRaised: '#2B2439',
  surfaceHigh: '#372E48',
  border: '#3B3150',

  heart: '#FF5C7F',
  soul: '#5FD98C',
  mind: '#A98CFF',
  health: '#FFB84D',

  primary: '#1FE0A0',
  primaryDim: '#128A63',
  accent: '#FF9F45',
  electric: '#3FC7E8',
  hype: '#FF4F9C',
  danger: '#FF5C7F',

  text: '#FFF6EC',
  textDim: '#B3A8BE',
  textFaint: '#7A6E88',

  gold: '#FFC94D',
  silver: '#C0BCC9',
  bronze: '#D98A52',

  promotion: '#1FE0A0',
  demotion: '#FF5C7F',
  neutral: '#3B3150',

  move: '#FF5C7F',
  sweat: '#FF5C7F',
  fuel: '#5FD98C',
  reset: '#A98CFF',
  vigor: '#FFB84D',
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
