/**
 * Tiers — the app's only progression system.
 *
 * Five tiers: Rookie, Regular, Rare, Epic, Mythic.
 *
 * This replaces the old stack of ten named levels + leagues + divisions +
 * promotion zones, which layered four different notions of "how good am I"
 * on top of each other. Nobody could answer "what tier am I?" without
 * qualifying which system they meant. One ladder, five rungs, done.
 *
 * ── WHY THIS VOCABULARY, NOT BRONZE/SILVER/GOLD/DIAMOND ───────────────────
 * The app previously ran two medal ladders side by side: Bronze→Diamond for
 * the user, and Rookie→Mythic for badge difficulty. Two five-ish-rung scales
 * both drawn as medals, and the Mythic badge colour was the same gold as the
 * Gold tier — so "I'm Gold" and "that's a Gold badge" looked related and
 * weren't. Collapsing to one vocabulary means a Rookie-tier player sees Rookie
 * badges as their natural next step, and the colour of a rung means the same
 * thing everywhere in the app.
 *
 * The rarity words also carry the right meaning for a ladder: they describe
 * how many people are up here, which is exactly what a tier is telling you.
 * The colours are imported from the badge ladder so the two can never drift.
 *
 * ── The two numbers a user has ─────────────────────────────────────────
 *   Health Points this month  → the leaderboard. Resets on the 1st.
 *   Health Points this year   → your tier. Resets 1 January.
 * ───────────────────────────────────────────────────────────────────────
 *
 * Both come from the same earned Health Points; nothing is earned twice.
 * The monthly reset keeps the board winnable for late joiners. The annual
 * reset makes Mythic mean "in great shape THIS year" rather than "signed up
 * early", which is the only way an exclusive tier stays meaningful.
 *
 * Thresholds are identical for every age band — deliberately. A perfect day is
 * 100 Health Points at every age (see ageTargets.ts), so the same tier means
 * the same consistency whether you're 25 or 65. Age-varying thresholds would
 * quietly re-introduce the unfairness the age-scaled targets exist to remove.
 */

import { AgeBand, TierKey } from '../types';
import type { Palette } from '../theme/palettes';

export type { TierKey };

/**
 * The one five-step ladder, as PALETTE ROLES rather than hexes.
 *
 * Tiers and badge rarity deliberately share this vocabulary — Rookie through
 * Mythic means the same thing in both — so they must not be able to drift
 * apart, and `RARITY` in badges.ts reads this same map.
 *
 * Roles, not colours, because `Tier` used to carry a hardcoded `color` and a
 * hardcoded two-stop `glow`. Both froze the OLD palette into a data file: Rare
 * was `#9B7CFF` and every glow ended in `#0A0A12`, neither of which exists in
 * any palette any more, so the tier tint painted a retired violet over whole
 * screens in broad daylight. Same failure as `PointMeta.color`, same fix —
 * the colour comes from the clock.
 */
export const LADDER_ROLE: Record<TierKey, keyof Palette> = {
  rookie: 'primary',
  regular: 'electric',
  rare: 'mind',
  epic: 'hype',
  mythic: 'gold',
};

/** The tier's colour in the palette currently on screen. */
export function ladderColor(key: TierKey, palette: Palette): string {
  return palette[LADDER_ROLE[key]] as string;
}

/**
 * Full-bleed backdrop stops for a tier: its own colour at low alpha, fading
 * into whatever the current background is.
 */
export function ladderGlow(key: TierKey, palette: Palette): [string, string] {
  // The same alpha reads very differently on the two grounds: 12% of a
  // saturated colour is a whisper over warm charcoal and a full wash over
  // cream. Light palettes get roughly half.
  return [ladderColor(key, palette) + (palette.isLight ? '12' : '1F'), palette.bg];
}

export interface Tier {
  key: TierKey;
  name: string;
  icon: string;
  /** Cumulative Health Points this year to reach the tier. */
  minYearHp: number;
  blurb: string;
}

/**
 * Thresholds are cumulative Health Points this year, DERIVED FROM SIMULATION
 * rather than guessed. Re-run `npm run simulate` after changing any of them.
 *
 * ── WHY THEY MOVED ────────────────────────────────────────────────────────
 * The previous set (2,500 / 7,000 / 14,000 / 24,000) was sized against a
 * "typical good day" of 65 HP. That arithmetic never worked: 24,000 / 65 =
 * 369 days, in a 365-day year. Mythic was literally unreachable at the rate
 * the docs described it in.
 *
 * They were also set before the consistency multiplier was applied to anything
 * and before activity, badge and clan bonuses paid out. With the economy
 * actually running, the old numbers put a casual user in Epic and everyone
 * above them in Mythic.
 *
 * ── WHAT EACH RUNG NOW MEANS ──────────────────────────────────────────────
 * Simulated year totals for the four archetypes in scripts/simulate.ts:
 *
 *   Casual        ~20,000   5k/day, active half the year        -> Rare
 *   Committed     ~59,000   10k/day, strong streaks, classes    -> Epic
 *   Athlete       ~99,000   25k/day plus regular races          -> Mythic
 *   Professional ~103,000   35k/day, marathon calendar          -> Mythic
 *
 * Rare sits just under a casual year on purpose: someone doing a moderate
 * amount should clear the middle rung late in the year and feel it, which is
 * the retention point the whole design exists to serve. Epic takes genuine
 * commitment. Mythic takes an athlete.
 */
export const TIERS: Tier[] = [
  {
    key: 'rookie',
    name: 'Rookie',
    icon: '🌱',
    minYearHp: 0,
    blurb: 'Everyone starts here. Getting the habit going.',
  },
  {
    key: 'regular',
    name: 'Regular',
    icon: '⚡',
    minYearHp: 8000,
    blurb: 'A couple of months of steady days. It has become routine.',
  },
  {
    key: 'rare',
    name: 'Rare',
    icon: '🔮',
    minYearHp: 18000,
    blurb: 'A solid year of moving most days. Most people never get here.',
  },
  {
    key: 'epic',
    name: 'Epic',
    icon: '🔥',
    minYearHp: 45000,
    blurb: 'A committed year — daily habit plus real training. Genuinely hard.',
  },
  {
    key: 'mythic',
    name: 'Mythic',
    icon: '👑',
    minYearHp: 90000,
    blurb: 'Athlete territory. A full year of serious training. Almost nobody.',
  },
];

export function tierFor(yearHp: number): Tier {
  return [...TIERS].reverse().find((t) => yearHp >= t.minYearHp) ?? TIERS[0];
}

export function nextTier(yearHp: number): Tier | null {
  return TIERS.find((t) => t.minYearHp > yearHp) ?? null;
}

/** 0-1 progress toward the next tier. Returns 1 at Mythic. */
export function tierProgress(yearHp: number): number {
  const cur = tierFor(yearHp);
  const nxt = nextTier(yearHp);
  if (!nxt) return 1;
  return (yearHp - cur.minYearHp) / (nxt.minYearHp - cur.minYearHp);
}

/**
 * A realistic good day, used only to translate tier thresholds into "about how
 * many days is that?". Not a target and never shown as one — a perfect day is
 * 100 HP, and assuming anyone strings together perfect days is how targets stop
 * feeling manageable.
 */
export const TYPICAL_GOOD_DAY_HP = 65;

export interface TierTarget {
  tier: Tier;
  yearHp: number;
  /** Roughly how many good days that represents. */
  approxDays: number;
  /** Roughly how many good days a week, spread across a full year. */
  daysPerWeek: number;
}

/**
 * Tier thresholds expressed the way a person actually plans: days, not points.
 *
 * Identical across age bands on purpose — `band` is accepted so callers can
 * show it alongside the user's own band without the numbers silently diverging
 * if someone later "helpfully" makes them age-specific.
 */
export function tierTargets(_band?: AgeBand): TierTarget[] {
  return TIERS.map((tier) => {
    const approxDays = Math.round(tier.minYearHp / TYPICAL_GOOD_DAY_HP);
    return {
      tier,
      yearHp: tier.minYearHp,
      approxDays,
      daysPerWeek: Math.round((approxDays / 365) * 7 * 10) / 10,
    };
  });
}

/** Days until Health Points reset for the leaderboard. */
export function daysUntilMonthReset(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Math.ceil((next.getTime() - now.getTime()) / 86400000);
}

/** Days until the tier year rolls over. */
export function daysUntilTierReset(now = new Date()): number {
  const next = new Date(now.getFullYear() + 1, 0, 1);
  return Math.ceil((next.getTime() - now.getTime()) / 86400000);
}
