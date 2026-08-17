/**
 * The consistency multiplier — one number, shown once.
 *
 * Applied to the monthly Health Points total. It replaces the old
 * active-days-only tier table, and the split is deliberate:
 *
 * ── THE FORMULA ────────────────────────────────────────────────────────
 *   multiplier = 1 + activeBonus + streakBonus     (capped at 2.0)
 *
 *   activeBonus = 0.30 · min(1, activeDays / 24)   ← milder
 *   streakBonus = 0.70 · min(1, streakDays / 21)   ← stronger
 * ───────────────────────────────────────────────────────────────────────
 *
 * **Streak outweighs active days better than 2:1**, because they reward
 * genuinely different behaviours. Twenty active days can be twenty scattered
 * days — a burst of enthusiasm, a gap, another burst. Twenty *consecutive*
 * days is a habit, and habit is the only thing that produces a health outcome.
 * Paying more for the harder, more meaningful pattern is the point.
 *
 * Active days still count for something, because a streak that breaks would
 * otherwise take the whole multiplier down with it — and a person who moved 24
 * days out of 30 has plainly had a good month whatever the calendar says.
 *
 * **Both reset on the 1st, with the points.** A multiplier that carried over
 * would compound month over month and hand early users a permanent edge, which
 * is exactly what the monthly reset exists to prevent.
 *
 * Note the thresholds are 24 days and 21 days, not 30 — full marks should be
 * reachable without a perfect month. Requiring 30/30 makes one missed day feel
 * like the month is over, which is when people stop opening the app.
 */

export const ACTIVE_DAYS_FOR_FULL = 24;
export const STREAK_DAYS_FOR_FULL = 21;
export const ACTIVE_BONUS_MAX = 0.3;
export const STREAK_BONUS_MAX = 0.7;
export const MULTIPLIER_CAP = 2.0;

export interface MultiplierBreakdown {
  /** The single number shown to the user, e.g. 1.6. */
  value: number;
  activeDays: number;
  streakDays: number;
  activeBonus: number;
  streakBonus: number;
  label: string;
  emoji: string;
  /** What would most raise the multiplier from here. */
  nextStep: string;
}

const BANDS: { min: number; label: string; emoji: string }[] = [
  { min: 1.8, label: 'Unbroken', emoji: '💎' },
  { min: 1.5, label: 'Locked in', emoji: '🔥' },
  { min: 1.25, label: 'Building', emoji: '📈' },
  { min: 1.05, label: 'Started', emoji: '🌱' },
  { min: 1.0, label: 'Warming up', emoji: '👋' },
];

export function multiplierFor(activeDays: number, streakDays: number): MultiplierBreakdown {
  const activeBonus = ACTIVE_BONUS_MAX * Math.min(1, activeDays / ACTIVE_DAYS_FOR_FULL);
  const streakBonus = STREAK_BONUS_MAX * Math.min(1, streakDays / STREAK_DAYS_FOR_FULL);
  const raw = Math.min(MULTIPLIER_CAP, 1 + activeBonus + streakBonus);
  // One decimal place — a multiplier reading 1.63x invites optimising the
  // second decimal instead of going for a walk.
  const value = Math.round(raw * 10) / 10;
  const band = BANDS.find((b) => value >= b.min) ?? BANDS[BANDS.length - 1];

  const streakGap = STREAK_DAYS_FOR_FULL - streakDays;
  const activeGap = ACTIVE_DAYS_FOR_FULL - activeDays;
  const nextStep =
    streakGap > 0
      ? `${streakGap} more day${streakGap === 1 ? '' : 's'} in a row for the full streak bonus`
      : activeGap > 0
      ? `${activeGap} more active day${activeGap === 1 ? '' : 's'} this month maxes it out`
      : "You're at the maximum. Nothing more to chase.";

  return {
    value,
    activeDays,
    streakDays,
    activeBonus: Math.round(activeBonus * 100) / 100,
    streakBonus: Math.round(streakBonus * 100) / 100,
    label: band.label,
    emoji: band.emoji,
    nextStep,
  };
}

/** Days until the multiplier resets with the monthly points. */
export function daysUntilMultiplierReset(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Math.ceil((next.getTime() - now.getTime()) / 86400000);
}
