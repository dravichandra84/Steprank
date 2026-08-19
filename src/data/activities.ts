/**
 * Activity catalogue — bonus Health Points, with monthly caps.
 *
 * Two jobs, and they happen to want the same thing:
 *
 *  1. **Anti-exploit.** Without caps, a big endurance bonus becomes the whole
 *     game: log four marathons, ignore everything else, win the month.
 *  2. **Anti-overexertion.** Running four marathons in a month is genuinely
 *     bad for a person. Sports-medicine guidance is consistent that endurance
 *     races need weeks of recovery, and the cardiac and overuse risks of
 *     stacking them are real, not theoretical.
 *
 * So the cap is not a grudging limit on a good thing — for the long events the
 * cap IS the health advice. The pattern the numbers encode: **daily movement
 * is generous and effectively uncapped; the longer and harder the event, the
 * scarcer the bonus.** A daily park walk you can do every day. An Ironman
 * counts once a quarter, which is roughly how often a human should do one.
 *
 * Note how the bonus-per-cap works out: twelve park walks (180 HP/month) beats
 * one marathon (200 HP) only slightly, and beats it comfortably on
 * points-per-unit-of-injury-risk. That's intentional. Showing up beats
 * heroics — the same message as the consistency multiplier.
 *
 * Every activity lists the smartwatch signals required to verify it. Nothing
 * here is self-reported: if the watch can't corroborate it, it doesn't score.
 */

import { AgeBand } from '../types';

export type ActivityKind =
  | 'walk'
  | 'park_walk'
  | 'yoga'
  | 'meditation'
  | 'zumba'
  | 'strength'
  | 'ride'
  | 'swim'
  | 'run_5k'
  | 'run_10k'
  | 'run_15k'
  | 'half_marathon'
  | 'marathon'
  | 'triathlon'
  | 'ironman';

/** Signals the watch must supply for the activity to count. */
export type VerificationSignal =
  | 'gps_distance'
  | 'heart_rate'
  | 'duration'
  | 'cadence'
  | 'elevation'
  | 'event_checkin'
  /**
   * A logged mindfulness session. Apple Health and Wear OS both record these
   * natively, which is the only reason meditation can be an activity here at
   * all — the rule in this file's header is that nothing self-reported scores,
   * and it applies to the calm things exactly as it does to the sweaty ones.
   */
  | 'mindful_minutes';

export interface ActivityDef {
  kind: ActivityKind;
  name: string;
  icon: string;
  /** Bonus Health Points on top of what the movement itself earns. */
  bonusHp: number;
  /** Times per month this bonus can be claimed. */
  monthlyCap: number;
  /** Watch signals required. Missing any = unverified, no bonus. */
  requires: VerificationSignal[];
  /** Roughly how long, for the UI. */
  typicalMinutes: number;
  /** Why this cap, in plain language. Shown in-app so it doesn't feel arbitrary. */
  capReason: string;
  /** Group activity — needs an event check-in, not just a solo session. */
  isCommunity?: boolean;
}

export const ACTIVITIES: Record<ActivityKind, ActivityDef> = {
  walk: {
    kind: 'walk',
    name: 'Daily walk',
    icon: '🚶',
    bonusHp: 0,
    monthlyCap: 31,
    requires: ['duration', 'cadence'],
    typicalMinutes: 30,
    capReason: 'No bonus needed — everyday walking already earns Heart Points directly.',
  },
  park_walk: {
    kind: 'park_walk',
    name: 'Park walk',
    icon: '🌳',
    bonusHp: 15,
    monthlyCap: 12,
    requires: ['gps_distance', 'duration', 'event_checkin'],
    typicalMinutes: 45,
    capReason: 'Three a week keeps it a habit rather than a points route.',
    isCommunity: true,
  },
  yoga: {
    kind: 'yoga',
    name: 'Yoga',
    icon: '🧘',
    bonusHp: 20,
    monthlyCap: 12,
    requires: ['heart_rate', 'duration'],
    typicalMinutes: 60,
    capReason: 'Three a week. Low-impact, so the cap is generous.',
  },
  meditation: {
    kind: 'meditation',
    name: 'Meditation',
    icon: '🧠',
    // Lower than yoga: a mindfulness session is shorter and asks less of the
    // body. It earns because consistency is the product's whole thesis, not
    // because it is exertion.
    bonusHp: 12,
    monthlyCap: 20,
    requires: ['mindful_minutes', 'duration'],
    typicalMinutes: 10,
    capReason: 'Most days of the month. Short and low-effort, so the cap is high.',
  },
  zumba: {
    kind: 'zumba',
    name: 'Zumba / dance',
    icon: '💃',
    bonusHp: 20,
    monthlyCap: 12,
    requires: ['heart_rate', 'duration'],
    typicalMinutes: 60,
    capReason: 'Three a week. Low-impact, so the cap is generous.',
  },
  strength: {
    kind: 'strength',
    name: 'Strength training',
    icon: '🏋️',
    bonusHp: 25,
    monthlyCap: 10,
    requires: ['heart_rate', 'duration'],
    typicalMinutes: 45,
    capReason: 'WHO recommends 2 sessions a week; the cap sits a little above that.',
  },
  ride: {
    kind: 'ride',
    name: 'Group ride',
    icon: '🚴',
    bonusHp: 25,
    monthlyCap: 8,
    requires: ['gps_distance', 'heart_rate', 'duration', 'elevation'],
    typicalMinutes: 90,
    capReason: 'Twice a week. Cycling inflates step-based scoring, so it is capped tighter.',
    isCommunity: true,
  },
  swim: {
    kind: 'swim',
    name: 'Swim',
    icon: '🏊',
    bonusHp: 25,
    monthlyCap: 10,
    requires: ['heart_rate', 'duration'],
    typicalMinutes: 45,
    capReason: 'No steps involved, so it needs its own bonus to count fairly.',
  },
  run_5k: {
    kind: 'run_5k',
    name: '5K',
    icon: '🏃',
    bonusHp: 40,
    monthlyCap: 4,
    requires: ['gps_distance', 'heart_rate', 'duration', 'cadence'],
    typicalMinutes: 30,
    capReason: 'Once a week is a healthy racing rhythm at this distance.',
  },
  run_10k: {
    kind: 'run_10k',
    name: '10K',
    icon: '🏃',
    bonusHp: 60,
    monthlyCap: 3,
    requires: ['gps_distance', 'heart_rate', 'duration', 'cadence'],
    typicalMinutes: 60,
    capReason: 'Three a month. Beyond that, recovery starts losing to volume.',
  },
  run_15k: {
    kind: 'run_15k',
    name: '15K',
    icon: '🏃',
    bonusHp: 80,
    monthlyCap: 2,
    requires: ['gps_distance', 'heart_rate', 'duration', 'cadence'],
    typicalMinutes: 90,
    capReason: 'Twice a month. Long enough to need real recovery between efforts.',
  },
  half_marathon: {
    kind: 'half_marathon',
    name: 'Half marathon',
    icon: '🎽',
    bonusHp: 120,
    monthlyCap: 2,
    requires: ['gps_distance', 'heart_rate', 'duration', 'cadence'],
    typicalMinutes: 135,
    capReason: 'Twice a month is already an aggressive racing calendar.',
  },
  marathon: {
    kind: 'marathon',
    name: 'Marathon',
    icon: '🏅',
    bonusHp: 200,
    monthlyCap: 1,
    requires: ['gps_distance', 'heart_rate', 'duration', 'cadence'],
    typicalMinutes: 270,
    capReason: 'Once a month. Full marathons need weeks of recovery — this cap is the health advice, not a limit on your fun.',
  },
  triathlon: {
    kind: 'triathlon',
    name: 'Triathlon',
    icon: '🏆',
    bonusHp: 250,
    monthlyCap: 1,
    requires: ['gps_distance', 'heart_rate', 'duration', 'event_checkin'],
    typicalMinutes: 180,
    capReason: 'Once a month, for the same recovery reasons as a marathon.',
  },
  ironman: {
    kind: 'ironman',
    name: 'Ironman',
    icon: '⚡',
    bonusHp: 400,
    monthlyCap: 1,
    requires: ['gps_distance', 'heart_rate', 'duration', 'event_checkin'],
    typicalMinutes: 750,
    capReason: 'Once a month at most, and realistically a few times a year. Nobody should be doing more.',
  },
};

export const ACTIVITY_ORDER: ActivityKind[] = [
  'park_walk', 'yoga', 'meditation', 'zumba', 'strength', 'swim', 'ride',
  'run_5k', 'run_10k', 'run_15k', 'half_marathon', 'marathon', 'triathlon', 'ironman',
];

/** Endurance events, grouped for the UI and for the age guidance below. */
export const ENDURANCE_KINDS: ActivityKind[] = [
  'run_15k', 'half_marathon', 'marathon', 'triathlon', 'ironman',
];

/**
 * Older bands get a tighter endurance calendar. Same reasoning as the
 * deviation penalty in ageTargets.ts — recovery capacity falls with age, so
 * the same racing schedule costs more. Applied as a multiplier on the cap,
 * never on the points earned: a 60-year-old finishing a marathon earns exactly
 * what a 25-year-old does. Only how often it can be repeated changes.
 */
const ENDURANCE_CAP_SCALE: Record<AgeBand, number> = {
  youth: 0.5,
  adult: 1,
  midlife: 1,
  mature: 0.75,
  senior: 0.5,
};

/**
 * Endurance allowances are counted over a YEAR, not a month.
 *
 * A whole-number monthly cap cannot express "less often than once a month", and
 * that is exactly the range the age scaling needs. Marathon, triathlon and
 * ironman all have `monthlyCap: 1`, so the old
 * `Math.max(1, Math.floor(1 * scale))` collapsed to 1 for every band: a
 * 70-year-old was allowed an Ironman bonus every month, identical to a
 * 25-year-old. The scaling silently did nothing for the three events where the
 * cap IS the health advice, and did work only for the two milder ones (15k and
 * half-marathon, 2/month -> 1).
 *
 * The `Math.max(1, ...)` was not the bug so much as a patch over it. Flooring
 * to 0 would have been worse — it locks an older user out of an event they are
 * perfectly entitled to finish, and contradicts the rule directly above that a
 * 60-year-old finishing a marathon earns exactly what a 25-year-old does. Only
 * how OFTEN it repeats may change, so the window has to be long enough for
 * "how often" to be sayable.
 *
 * Twelve months makes every scale factor land on a whole number with no
 * rounding loss, and matches the tier year the user already sees reset.
 */
export const ENDURANCE_WINDOW_MONTHS = 12;

export interface ActivityAllowance {
  /** Times the bonus may be claimed within `windowMonths`. Never below 1. */
  limit: number;
  windowMonths: number;
  /** Ready-to-render phrasing, e.g. "2x a month" or "6x a year". */
  label: string;
}

export function allowanceFor(kind: ActivityKind, band: AgeBand): ActivityAllowance {
  const def = ACTIVITIES[kind];

  if (!ENDURANCE_KINDS.includes(kind)) {
    return { limit: def.monthlyCap, windowMonths: 1, label: `${def.monthlyCap}x a month` };
  }

  const perYear = def.monthlyCap * ENDURANCE_WINDOW_MONTHS * ENDURANCE_CAP_SCALE[band];
  // Never zero: the bonus may become rare, but it is never unreachable.
  const limit = Math.max(1, Math.round(perYear));
  return { limit, windowMonths: ENDURANCE_WINDOW_MONTHS, label: `${limit}x a year` };
}

/**
 * @deprecated Use `allowanceFor` — a monthly integer cannot express the
 * endurance frequencies. Kept only so a caller that wants a rough per-month
 * figure has one; it rounds UP, so it must not be used to gate a claim.
 */
export function monthlyCapFor(kind: ActivityKind, band: AgeBand): number {
  const a = allowanceFor(kind, band);
  return a.windowMonths === 1 ? a.limit : Math.ceil(a.limit / a.windowMonths);
}

export interface ClaimResult {
  bonusHp: number;
  counted: boolean;
  reason?: string;
  /** Claims left inside the activity's own window — a month, or a year. */
  remainingThisWindow: number;
}

/**
 * Whether an activity earns its bonus, given how many times it's already been
 * claimed this month.
 *
 * A capped-out activity still COUNTS as movement — the steps, distance and
 * active minutes all score normally through the usual Heart Points path. Only
 * the extra event bonus stops. That distinction matters: telling someone their
 * run didn't count at all would be both false and the kind of thing that makes
 * people stop logging honestly.
 */
export function claimActivity(
  kind: ActivityKind,
  /** Claims already made inside this activity's own window (see allowanceFor). */
  claimedThisWindow: number,
  band: AgeBand,
  verified: VerificationSignal[]
): ClaimResult {
  const def = ACTIVITIES[kind];
  const { limit, windowMonths, label } = allowanceFor(kind, band);
  const remaining = Math.max(0, limit - claimedThisWindow);
  const period = windowMonths === 1 ? 'this month' : 'this year';

  const missing = def.requires.filter((r) => !verified.includes(r));
  if (missing.length > 0) {
    return {
      bonusHp: 0,
      counted: false,
      reason: `Needs ${missing.join(', ')} from your watch to be verified.`,
      remainingThisWindow: remaining,
    };
  }

  if (remaining <= 0) {
    return {
      bonusHp: 0,
      counted: false,
      reason: `You've claimed ${def.name} ${limit} time${limit === 1 ? '' : 's'} ${period} — the limit is ${label}. Your movement still counts, only the bonus is capped. ${def.capReason}`,
      remainingThisWindow: 0,
    };
  }

  return { bonusHp: def.bonusHp, counted: true, remainingThisWindow: remaining - 1 };
}

/**
 * Hard ceiling on total bonus HP in a month, across every activity combined.
 *
 * The per-activity caps alone leave a theoretical ceiling near 3,000 HP — about
 * a whole month of perfect base scoring — because they were set independently.
 * No real person does sixty sessions in a month, but "no real person would"
 * is not a guardrail, and the exploit is obvious once someone goes looking.
 *
 * 600 is roughly 20% of a perfect month (100 HP/day). Enough that events feel
 * genuinely rewarding, not enough that event-stacking beats simply showing up
 * every day — which is the behaviour the whole product is trying to build.
 */
export const MONTHLY_BONUS_CEILING = 600;

/** Applies the overall ceiling to a month's accumulated bonus. */
export function cappedMonthlyBonus(rawBonusHp: number): {
  bonusHp: number;
  ceilingHit: boolean;
} {
  return {
    bonusHp: Math.min(rawBonusHp, MONTHLY_BONUS_CEILING),
    ceilingHit: rawBonusHp > MONTHLY_BONUS_CEILING,
  };
}

/** Theoretical per-activity sum, before the overall ceiling. Diagnostics only. */
export function maxMonthlyBonus(band: AgeBand): number {
  return ACTIVITY_ORDER.reduce(
    (sum, k) => sum + ACTIVITIES[k].bonusHp * monthlyCapFor(k, band),
    0
  );
}
