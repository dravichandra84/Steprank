/**
 * Palette accessibility check.
 *
 * Runs the REAL exported palettes through contrast and colour-vision maths.
 * If this disagrees with the app, the app is what's wrong.
 *
 * Run with:  npm run palette
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 * The palette used to be a matter of taste, and taste drifted. `heart`,
 * `danger` and `demotion` were all #FF3D71 — the colour meaning "you moved
 * today" was the colour meaning "something went wrong". DAY `gold` sat at
 * 2.61:1 on white, below even AA-large, while carrying the podium. And the
 * three pillars, which are told apart by colour alone in the HP breakdown and
 * the day-log dots, were 12.1 ΔE apart under deuteranopia — visually one
 * colour for roughly 8% of men.
 *
 * None of that is visible by reading hex codes. All of it is obvious the
 * moment you measure. This repo already learned that lesson once with badge
 * progress, which was hand-typed on all 95 badges and contradicted the very
 * screens it sat on; the fix there was to derive it and assert it. Same fix.
 *
 * ── WHAT IS AND IS NOT ASSERTED, AND WHY ──────────────────────────────────
 * Colour separation is only required where colour is the ONLY thing carrying
 * the meaning. Three rules, each tied to a real screen:
 *
 *   PILLARS   heart/mind/soul appear as bare coloured bars and dots, and are
 *             checked under simulated dichromacy as well as normal vision.
 *             This is the strictest rule because it is the only encoding.
 *
 *   RARITY    BadgeGrid draws the medal border and the progress fill in the
 *             rarity colour with NO rarity label in the cell, so the five-step
 *             ladder is colour-only there. Checked in normal vision only:
 *             five simultaneous categories cannot survive dichromacy on colour
 *             alone within the AA band — the maths does not allow it — and the
 *             badge's own icon and name still identify it.
 *
 *   DANGER    Only has to be distinguishable from `heart`, which it was
 *             literally identical to. It is NOT checked against `hype`: Epic
 *             badges live in the badge grid, destructive confirmations live in
 *             Settings, and there is no screen where a user must tell them
 *             apart.
 *
 * The rule this file cannot enforce, and which matters more than any of the
 * above: COLOUR IS NEVER THE ONLY SIGNAL. Every pillar-coloured element should
 * also carry its glyph or its label — POINTS[kind].icon already provides them.
 */

import { PALETTES, type Palette } from '../src/theme/palettes';
import { RARITY } from '../src/data/badges';

// ── Thresholds ────────────────────────────────────────────────────────────

/** WCAG 1.4.3 AA, normal-size body text. */
const AA_TEXT = 4.5;
/**
 * WCAG 1.4.11 (non-text UI components) and 1.4.3 (large text) both ask 3:1,
 * and that is what the chromatic roles actually are: ring strokes, bar fills,
 * pills and large bold numerals.
 *
 * Holding them to 4.5:1 was a mistake, and a visible one. On a white card only
 * dark colours clear 4.5, so the first version of this palette came out as
 * brick red and mud ochre — Heart and Soul only 21.3 ΔE apart in NORMAL vision,
 * which is "technically different" rather than "obviously different". Chasing
 * the dichromat case had quietly cost the case every single user experiences.
 *
 * THE COST, STATED PLAINLY: a chromatic role at 3:1 is NOT sufficient for small
 * body text on a light ground. Pillar colours are for graphics, large numerals
 * and pills. Small text takes `text` or `textDim`.
 */
const AA_GRAPHIC = 3.0;

/**
 * CIEDE2000 ΔE at which two swatches read as different CATEGORIES rather than
 * two shades of one. Normal vision gets the higher bar because it is what
 * everyone sees; below ~30 the pillars start reading as a family rather than as
 * three things.
 */
const MIN_DELTA_E_NORMAL = 35;
/**
 * Dichromacy gets a lower bar, because red-vs-amber cannot be pushed further
 * apart without making one of them near-black. This is the margin, not the
 * fix — the fix is that colour is never the only signal.
 */
const MIN_DELTA_E_DICHROMAT = 20;
/** Ladders and `danger` are checked in normal vision at this bar. */
const MIN_DELTA_E = 20;

/** Body text, plus the text-safe pillar variant. */
const TEXT_ROLES = ['text', 'textDim', 'soulInk'] as const;
/** Graphics, pills, large numerals. */
const CHROMATIC_ROLES = [
  'heart', 'mind', 'health', 'primary', 'primaryDim', 'accent',
  'electric', 'hype', 'danger', 'gold', 'silver', 'bronze',
] as const;
/**
 * `soul` is exempt from the 3:1 graphic floor, and this is the one deliberate
 * hole in this file.
 *
 * Yellow cannot be both bright and 3:1 on white — the floor caps ANY hue at
 * about 0.27 relative luminance, which is a gold-brown. Two attempts at a
 * single Soul token produced exactly that, and it looked like mud.
 *
 * The exemption is safe only because Soul never carries meaning alone:
 *  · the ring's VALUE is its arc length, not its colour;
 *  · the ring's IDENTITY is the 🥗 glyph sitting inside it;
 *  · every small numeral uses `soulInk`, which is checked at 4.5:1.
 * If any of those three stops being true, this exemption has to go with it.
 */
const SOUL_GRAPHIC_FLOOR = 2.0;
const FOREGROUNDS = [...TEXT_ROLES, ...CHROMATIC_ROLES, 'soul', 'textFaint'] as const;

function floorFor(role: string): number {
  if ((TEXT_ROLES as readonly string[]).includes(role)) return AA_TEXT;
  if (role === 'soul') return SOUL_GRAPHIC_FLOOR;
  return AA_GRAPHIC;   // includes `textFaint`, a micro-label
}

/** Every role the Palette type promises, so a new palette cannot ship partial. */
const ALL_ROLES = [
  'bg', 'surface', 'surfaceRaised', 'surfaceHigh', 'border',
  ...FOREGROUNDS,
  'promotion', 'demotion', 'neutral',
  'move', 'sweat', 'fuel', 'reset', 'vigor',
] as const;

// ── Colour maths ──────────────────────────────────────────────────────────

const srgbToLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const linearToSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16) / 255);
const toHex = (rgb: number[]) =>
  '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

/** WCAG 2.x relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio, 1:1 to 21:1. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export type Vision = 'normal' | 'deuteranopia' | 'protanopia';

const RGB_TO_LMS = [
  [0.31399, 0.63951, 0.04649],
  [0.15537, 0.75789, 0.08670],
  [0.01775, 0.10945, 0.87247],
];
const LMS_TO_RGB = [
  [5.47221206, -4.6419601, 0.16963708],
  [-1.1252419, 2.29317094, -0.1678952],
  [0.02980165, -0.19318073, 1.16364789],
];
const apply = (m: number[][], v: number[]) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);

/**
 * Viénot, Brettel & Mollon (1999) dichromat simulation — what a colour looks
 * like to someone missing the M cones (deuteranopia) or the L cones
 * (protanopia). Together those are the overwhelming majority of colour
 * blindness, and both lose the red–green axis while keeping blue–yellow.
 */
export function simulate(hex: string, vision: Vision): string {
  if (vision === 'normal') return hex;
  const lms = apply(RGB_TO_LMS, toRgb(hex).map(srgbToLinear));
  const shifted =
    vision === 'deuteranopia'
      ? [lms[0], 0.494207 * lms[0] + 1.24827 * lms[2], lms[2]]
      : [2.02344 * lms[1] - 2.52581 * lms[2], lms[1], lms[2]];
  return toHex(apply(LMS_TO_RGB, shifted).map(linearToSrgb));
}

function toLab(hex: string): [number, number, number] {
  const [r, g, b] = toRgb(hex).map(srgbToLinear);
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/**
 * CIEDE2000. Contrast ratio alone cannot answer "can these be told apart" —
 * it only sees lightness, so it calls blue and yellow at the same lightness
 * identical. This is the metric that matches how people actually see.
 */
export function deltaE(hex1: string, hex2: string): number {
  const [L1, a1, b1] = toLab(hex1);
  const [L2, a2, b2] = toLab(hex2);
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;
  const cBar = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - Math.sqrt(Math.pow(cBar, 7) / (Math.pow(cBar, 7) + Math.pow(25, 7))));
  const ap1 = (1 + g) * a1, ap2 = (1 + g) * a2;
  const cp1 = Math.hypot(ap1, b1), cp2 = Math.hypot(ap2, b2);
  const hue = (b: number, ap: number) => (b === 0 && ap === 0 ? 0 : (Math.atan2(b, ap) * DEG + 360) % 360);
  const hp1 = hue(b1, ap1), hp2 = hue(b2, ap2);
  const dLp = L2 - L1, dCp = cp2 - cp1;
  let dhp = 0;
  if (cp1 * cp2 !== 0) {
    dhp = hp2 - hp1;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(cp1 * cp2) * Math.sin((dhp / 2) * RAD);
  const lBar = (L1 + L2) / 2, cpBar = (cp1 + cp2) / 2;
  let hBar: number;
  if (cp1 * cp2 === 0) hBar = hp1 + hp2;
  else if (Math.abs(hp1 - hp2) <= 180) hBar = (hp1 + hp2) / 2;
  else hBar = hp1 + hp2 < 360 ? (hp1 + hp2 + 360) / 2 : (hp1 + hp2 - 360) / 2;
  const t =
    1 - 0.17 * Math.cos((hBar - 30) * RAD) + 0.24 * Math.cos(2 * hBar * RAD)
      + 0.32 * Math.cos((3 * hBar + 6) * RAD) - 0.20 * Math.cos((4 * hBar - 63) * RAD);
  const sL = 1 + (0.015 * Math.pow(lBar - 50, 2)) / Math.sqrt(20 + Math.pow(lBar - 50, 2));
  const sC = 1 + 0.045 * cpBar;
  const sH = 1 + 0.015 * cpBar * t;
  const rT =
    -Math.sin(2 * (30 * Math.exp(-Math.pow((hBar - 275) / 25, 2))) * RAD)
    * 2 * Math.sqrt(Math.pow(cpBar, 7) / (Math.pow(cpBar, 7) + Math.pow(25, 7)));
  return Math.sqrt(
    Math.pow(dLp / sL, 2) + Math.pow(dCp / sC, 2) + Math.pow(dHp / sH, 2)
      + rT * (dCp / sC) * (dHp / sH)
  );
}

// ── Checks ────────────────────────────────────────────────────────────────

interface Check { label: string; pass: boolean; detail: string; }
const checks: Check[] = [];
const pad = (s: string, n: number) => s.padEnd(n);

const VISIONS: Vision[] = ['normal', 'deuteranopia', 'protanopia'];
/** `name`/`isLight` are not colours, so pillar keys are narrowed to the hex roles. */
type ColourRole = Exclude<keyof Palette, 'name' | 'isLight'>;
const PILLAR_PAIRS: [ColourRole, ColourRole][] = [
  ['heart', 'soul'], ['heart', 'mind'], ['soul', 'mind'],
];

console.log('\n' + '='.repeat(78));
console.log('PALETTE CHECK');
console.log('='.repeat(78));

for (const [name, palette] of Object.entries(PALETTES) as [string, Palette][]) {
  const upper = name.toUpperCase();

  // 1 · Every role the type promises is actually present.
  const missing = ALL_ROLES.filter((r) => !palette[r]);
  checks.push({
    label: `${upper}: every role defined`,
    pass: missing.length === 0,
    detail: missing.length ? `missing ${missing.join(', ')}` : `${ALL_ROLES.length} roles`,
  });

  // 2 · Contrast, against both the card and the page behind it.
  let worstRole = '', worstRatio = Infinity;
  const belowAA: string[] = [];
  for (const role of FOREGROUNDS) {
    const ratio = Math.min(contrast(palette[role], palette.surface), contrast(palette[role], palette.bg));
    const need = floorFor(role);
    if (ratio < need) belowAA.push(`${role} ${palette[role]} ${ratio.toFixed(2)}:1`);
    if (ratio < worstRatio) { worstRatio = ratio; worstRole = role; }
  }
  checks.push({
    label: `${upper}: contrast`,
    pass: belowAA.length === 0,
    detail: belowAA.length ? belowAA.join('; ') : `worst ${worstRole} ${worstRatio.toFixed(2)}:1`,
  });

  // 3 · Pillars. Normal vision and dichromacy are separate bars — see the
  //     threshold comments for why they are not the same number.
  let normalWorst = Infinity, normalWhere = '';
  for (const [a, b] of PILLAR_PAIRS) {
    const d = deltaE(palette[a], palette[b]);
    if (d < normalWorst) { normalWorst = d; normalWhere = `${a}|${b}`; }
  }
  checks.push({
    label: `${upper}: pillars, normal vision`,
    pass: normalWorst >= MIN_DELTA_E_NORMAL,
    detail: `worst ΔE ${normalWorst.toFixed(1)} (${normalWhere})`,
  });

  let dichWorst = Infinity, dichWhere = '';
  for (const vision of VISIONS.filter((v) => v !== 'normal')) {
    for (const [a, b] of PILLAR_PAIRS) {
      const d = deltaE(simulate(palette[a], vision), simulate(palette[b], vision));
      if (d < dichWorst) { dichWorst = d; dichWhere = `${a}|${b} under ${vision}`; }
    }
  }
  checks.push({
    label: `${upper}: pillars, colour blind`,
    pass: dichWorst >= MIN_DELTA_E_DICHROMAT,
    detail: `worst ΔE ${dichWorst.toFixed(1)} (${dichWhere})`,
  });

  // 4 · danger must not read as heart. They used to be the same hex.
  const dangerHeart = deltaE(palette.danger, palette.heart);
  checks.push({
    label: `${upper}: danger is not heart`,
    pass: dangerHeart >= MIN_DELTA_E && palette.danger !== palette.heart,
    detail: `ΔE ${dangerHeart.toFixed(1)}`,
  });

  // 5 · A tier drop is not an error, so demotion must not be a red.
  checks.push({
    label: `${upper}: demotion is neutral`,
    pass: palette.demotion !== palette.danger && palette.demotion !== palette.heart,
    detail: `demotion ${palette.demotion}`,
  });
}

// 6 · The badge rarity ladder, checked on the real RARITY map so a mis-pointed
//     role is caught rather than only a bad hex.
{
  const entries = Object.entries(RARITY);
  let worst = Infinity, where = '';
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const d = deltaE(entries[i][1].color, entries[j][1].color);
      if (d < worst) { worst = d; where = `${entries[i][0]}|${entries[j][0]}`; }
    }
  }
  checks.push({
    label: 'RARITY: five distinct steps',
    pass: worst >= MIN_DELTA_E,
    detail: `worst ΔE ${worst.toFixed(1)} (${where})`,
  });
}

for (const c of checks) {
  console.log(`  ${c.pass ? 'PASS' : 'FAIL'}  ${pad(c.label, 34)} ${c.detail}`);
}
console.log('='.repeat(78) + '\n');

if (checks.some((c) => !c.pass)) {
  console.error('Palette check failed — see FAIL above.');
  process.exit(1);
}
