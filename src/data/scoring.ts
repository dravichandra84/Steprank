import { DailyTarget } from './ageTargets';
import { multiplierFor } from './multiplier';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * HEALTH POINTS — THE CANONICAL ECONOMY
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * This module is the single source of truth for what a day, a month and a year
 * are worth. Nothing else may define a pillar weight, a point budget, a cap or
 * a multiplier.
 *
 * ── WHY IT LOOKS LIKE THIS ────────────────────────────────────────────────
 * Two things were wrong, and they compounded.
 *
 * 1. Scoring used an inverted-U: full marks in a 1.0-1.25x band, then decay
 *    past it. The intent was anti-overexertion. The effect on the people it
 *    was aimed at was the opposite of intended — a professional athlete
 *    training at 25-40k steps/day sat permanently in the decay zone and scored
 *    WORSE than a 12k/day office worker. `personalisedTarget()` was added to
 *    rescue them by raising their target, but its ramp capped at 1.46x the age
 *    baseline, so past ~12.5k steps every extra step still lowered the score.
 *
 * 2. Nothing accumulated. `scoreDay()` was the only function producing HP, and
 *    the month/year totals driving the tier were hand-typed constants. Every
 *    bonus in the product — activities, badges, clan events, the consistency
 *    multiplier — was computed, rendered, and added to nothing.
 *
 * So: the curve is gone, and the economy is real.
 *
 * ── THE FORMULA ───────────────────────────────────────────────────────────
 *
 *   DAY    heart = min(HEART_CAP, 70 x steps/target)     linear, never decays
 *          mind  = 0-20   bedtime CONSISTENCY, never duration
 *          soul  = 0-10   meals photographed in-app, 5 each
 *          day   = min(dailyCap, heart + mind + soul)
 *
 *   MONTH  (sum of days x consistency multiplier) + activity + badge + clan
 *
 *   YEAR   sum of months -> tier
 *
 * More movement never scores less than less movement. That is the property the
 * old curve violated and the reason it was removed.
 *
 * ── WHAT STILL BOUNDS A DAY ───────────────────────────────────────────────
 * `dailyCap` (1.5x a perfect day) is now the ONLY bound, and it is load-bearing
 * for two separate reasons:
 *
 *   - Health: it stops the app paying unlimited points for unlimited volume.
 *   - Anti-cheat: it removes the payoff for spoofing. A faked 100,000-step day
 *     is worth exactly the same as a real 15,000-step one, so the fraud buys
 *     nothing. PRODUCT-NOTES.md treats this as a hard requirement, and with the
 *     curve gone the cap is the only thing still delivering it.
 *
 * The cap was previously declared on DailyTarget and read by nothing.
 *
 * ── THE PILLAR SPLIT ──────────────────────────────────────────────────────
 * Heart carries 70% because movement is the highest-effort, best-verified
 * signal. Sleep carries 20% and is scored on consistency, which is behaviour a
 * person can change — scoring duration turns one bad night into a punishment.
 * Meals carry 10% precisely because a photo is the weakest provenance in the
 * app; food is a nudge, not a lever, and recognition for eating well is paid in
 * badges instead.
 * ═══════════════════════════════════════════════════════════════════════════
 */

/** The only place these numbers exist. A perfect ordinary day sums to 100. */
export const PILLAR_BUDGET = { heart: 70, mind: 20, soul: 10 } as const;

export const PERFECT_DAY =
  PILLAR_BUDGET.heart + PILLAR_BUDGET.mind + PILLAR_BUDGET.soul;

/**
 * A day may be worth at most 1.5x a perfect one. See "WHAT STILL BOUNDS A DAY".
 * Exported so `dailyTargetFor` derives `dailyCap` from it rather than repeating
 * the 1.5.
 */
export const DAILY_CAP_MULTIPLE = 1.5;

/**
 * Heart's own ceiling, before the whole-day cap applies.
 *
 * Set at 2x the Heart budget so a genuinely huge day is clearly worth more than
 * a target day (140 vs 70) while still leaving Mind and Soul worth chasing — a
 * pure step-machine tops out at 140 of a possible 150, so the last 10 points
 * still require sleeping and eating. Without this, steps alone would swamp the
 * other two pillars entirely and the three-pillar design would be decorative.
 */
export const HEART_CAP = PILLAR_BUDGET.heart * 2;

/** Meals: 5 points each, two a day, which exactly fills Soul's budget of 10. */
export const MEAL_POINTS = 5;
export const MEAL_DAILY_CAP = PILLAR_BUDGET.soul / MEAL_POINTS; // = 2

export interface DayScore {
  heart: number;
  mind: number;
  soul: number;
  /** Before the daily cap — useful for showing what was trimmed and why. */
  raw: number;
  total: number;
  /** True when the cap bit, so the UI can explain rather than silently trim. */
  capped: boolean;
}

/**
 * Heart Points from steps. Linear, monotonic, capped.
 *
 * `ratio` past 1.0 keeps earning at the same rate rather than decaying — an
 * athlete at 3x target earns the cap, not a penalty.
 */
export function heartPointsFromSteps(steps: number, target: DailyTarget): number {
  if (target.steps <= 0) return 0;
  const earned = PILLAR_BUDGET.heart * (Math.max(0, steps) / target.steps);
  return Math.round(Math.min(HEART_CAP, earned));
}

/**
 * Mind Points from bedtime consistency (0-100), mapped onto the full 20-point
 * budget. Duration is deliberately NOT an input — see PRODUCT-NOTES.md.
 */
export function mindPointsFromConsistency(consistencyScore: number): number {
  const clamped = Math.max(0, Math.min(100, consistencyScore));
  return Math.round((clamped / 100) * PILLAR_BUDGET.mind);
}

/** Soul Points from meals logged today, capped so the budget can't be exceeded. */
export function soulPointsFromMeals(mealsLogged: number): number {
  return Math.min(PILLAR_BUDGET.soul, Math.max(0, mealsLogged) * MEAL_POINTS);
}

/**
 * Naps: 2 points each, two a day, inside Mind's existing 20-point budget.
 *
 * ── WHY FLAT AND NOT BY LENGTH ────────────────────────────────────────────
 * A nap has no bedtime to be consistent about, so it cannot be scored the way
 * the night is. The obvious alternative — pay by minutes slept — is the one
 * thing the sleep design rules out: docs/PRODUCT-NOTES.md is explicit that
 * scoring duration punishes insomnia, shift work, a newborn and illness, and
 * that the orthosomnia risk scales with how much the score matters.
 *
 * So a nap pays a flat amount for having happened, exactly the way a meal
 * does. Sleeping longer never earns more; it just doesn't cost anything
 * either. The shape here is deliberately identical to soulPointsFromMeals.
 */
export const NAP_POINTS = 2;
export const NAP_DAILY_CAP = 2;

/**
 * The whole Mind pillar: bedtime consistency, plus anything naps added.
 *
 * Bounded by PILLAR_BUDGET.mind so the two sources can never combine past the
 * pillar's share of a perfect day, and never negative.
 */
export function mindPoints(consistencyScore: number, naps = 0): number {
  const fromBedtime = mindPointsFromConsistency(consistencyScore);
  const fromNaps = Math.min(NAP_DAILY_CAP, Math.max(0, naps)) * NAP_POINTS;
  return Math.min(PILLAR_BUDGET.mind, fromBedtime + fromNaps);
}

/**
 * Longest streak, where a rest day bridges rather than breaks.
 *
 * ── REST DAYS DO NOT BREAK A STREAK ───────────────────────────────────────
 * This is the rule the app has been telling users for months with no code
 * behind it — data/badges.ts ships the line "Rest days never break a streak
 * here. That is deliberate." Nothing computed a streak at all, so whether a
 * 7-day badge was reachable for someone who takes weekends off was undefined.
 *
 * ── WHY ONE REST DAY AND NOT UNLIMITED ────────────────────────────────────
 * "Rest never breaks it" taken literally makes every streak 365 days long,
 * because a day you did nothing is indistinguishable from a day you rested,
 * and the badge ladder collapses. So a SINGLE rest day is bridged — the
 * streak survives it and continues counting — and two in a row ends the run.
 *
 * That is the honest version of the promise: one day off is part of training,
 * a week off is a break. It also makes the ladder work for a normal week —
 * Mon–Fri active with a rested Saturday carries the streak through Sunday.
 *
 * Rest days bridge the run but do not add to its length; only days you turned
 * up for count toward the number.
 */
export function streakDays(days: { hitGoal: boolean; isRestDay?: boolean }[]): number {
  let best = 0;
  let run = 0;
  let restRun = 0;

  for (const d of days) {
    if (d.hitGoal) {
      run += 1;
      restRun = 0;
      best = Math.max(best, run);
    } else if (d.isRestDay && restRun === 0 && run > 0) {
      // One rest day is bridged: the run survives but does not grow.
      restRun = 1;
    } else {
      run = 0;
      restRun = 0;
    }
  }
  return best;
}

/** A whole day, scored and bounded. */
export function scoreDay(input: {
  steps: number;
  target: DailyTarget;
  sleepConsistency: number;
  mealsLogged: number;
  /** Daytime sleeps recorded by the watch. Flat-scored — see NAP_POINTS. */
  naps?: number;
}): DayScore {
  const heart = heartPointsFromSteps(input.steps, input.target);
  const mind = mindPoints(input.sleepConsistency, input.naps ?? 0);
  const soul = soulPointsFromMeals(input.mealsLogged);

  const raw = heart + mind + soul;
  const total = Math.min(input.target.dailyCap, raw);

  return { heart, mind, soul, raw, total, capped: raw > total };
}

// ══════════════════════════ MONTH ══════════════════════════

export interface MonthInput {
  /** Each day's `total` from scoreDay. */
  dailyTotals: number[];
  activeDays: number;
  streakDays: number;
  /** Already capped by activities.ts MONTHLY_BONUS_CEILING. */
  activityBonusHp?: number;
  /** One-time grants for badges earned during this month. */
  badgeBonusHp?: number;
  /** Verified clan-event check-in bonuses. */
  clanBonusHp?: number;
}

export interface MonthScore {
  /** Sum of daily totals, before the multiplier. */
  earned: number;
  multiplier: number;
  /** earned x multiplier. */
  multiplied: number;
  activityBonusHp: number;
  badgeBonusHp: number;
  clanBonusHp: number;
  total: number;
}

/**
 * A month.
 *
 * ── WHY THE MULTIPLIER ONLY TOUCHES EARNED DAYS ───────────────────────────
 * The consistency multiplier scales the days you actually turned up for, not
 * the bonuses. Applying it to bonuses too would mean a 2x month silently turns
 * a 600-point activity ceiling into 1,200 — the ceiling would stop being a
 * ceiling, and the number in activities.ts would be a lie. It would also pay
 * twice for the same behaviour, since racing already earns both the day's steps
 * and the activity bonus.
 *
 * The multiplier itself was computed and displayed for the whole of Phase 1
 * while multiplying nothing, despite its own docstring claiming otherwise. This
 * is where that claim becomes true.
 */
export function scoreMonth(input: MonthInput): MonthScore {
  const earned = input.dailyTotals.reduce((s, d) => s + d, 0);
  const multiplier = multiplierFor(input.activeDays, input.streakDays).value;
  const multiplied = Math.round(earned * multiplier);

  const activityBonusHp = input.activityBonusHp ?? 0;
  const badgeBonusHp = input.badgeBonusHp ?? 0;
  const clanBonusHp = input.clanBonusHp ?? 0;

  return {
    earned,
    multiplier,
    multiplied,
    activityBonusHp,
    badgeBonusHp,
    clanBonusHp,
    total: multiplied + activityBonusHp + badgeBonusHp + clanBonusHp,
  };
}

/** A year is just its months. Drives the tier — see tiers.ts. */
export function scoreYear(months: MonthScore[]): number {
  return months.reduce((s, m) => s + m.total, 0);
}


/**
 * How points work, in the user's words.
 *
 * Lives here rather than in mockData because it is not mock anything — it is a
 * description of the rules in this file, and it should be edited in the same
 * breath as the rules themselves. It renders in Settings; it used to sit on the
 * Session screen, which is where you go to start a workout, not to read policy.
 */
export const POINTS_RULES = [
  '1 point per minute of verified active time',
  '2× points while heart rate is in a moderate-or-higher zone',
  'Session must be started and ended in the app',
  'GPS distance and step distance must roughly agree',
  // Said "streaks and league" until the leagues→tiers rewrite left it behind.
  'Steps synced outside a session still count for streaks and your tier — just not for prizes',
];
