/**
 * Age-banded daily targets — the "ideal day", not the maximum day.
 *
 * The whole point of this module is to answer: what does a good day look like
 * for THIS person, given their age and body? Hitting the target is a full
 * 100-point day.
 *
 * NOTE: points no longer stop at the target. Scoring is linear and bounded only
 * by the daily cap (see scoring.ts) — the old inverted-U that decayed past
 * 1.25x was removed because it made a professional athlete score below an
 * office worker. The targets below still set the RATE at which points are
 * earned, so they remain load-bearing. The research is what sizes them:
 *
 *  - Steps: Paluch et al. 2022 (Lancet Public Health, 15-cohort meta-analysis,
 *    n=47,471) found all-cause mortality benefit PLATEAUS at ~8,000-10,000
 *    steps/day under age 60, and ~6,000-8,000 at 60+. Past the plateau, extra
 *    steps bought no further longevity benefit. This is the single most
 *    important finding for us: rewarding volume without limit rewards
 *    something the evidence says has stopped helping.
 *  - Activity: WHO 2020 guidelines — 60 min/day moderate-to-vigorous for ages
 *    5-17; 150-300 min/week moderate for adults 18-64; same for 65+ with added
 *    balance work.
 *  - Sleep: AASM/SRS consensus — 9-12h for ages 6-12, 8-10h for 13-18, 7h+ for
 *    adults with no upper limit specified.
 *
 * IMPORTANT — sleep is still scored on CONSISTENCY, not duration. The hour
 * figures below describe a healthy night for the age band and are used for
 * gentle guidance text only. They never dock points. Scoring sleep duration
 * punishes insomnia, shift work, new babies and illness, and measurably
 * worsens sleep (orthosomnia). See PRODUCT-NOTES.md — this constraint holds
 * regardless of age band.
 */

import { AgeBand } from '../types';
import { DAILY_CAP_MULTIPLE, PERFECT_DAY } from './scoring';

export interface AgeBandMeta {
  key: AgeBand;
  label: string;
  minAge: number;
  /** Exclusive upper bound; null = no upper bound. */
  maxAge: number | null;
  /** Step target — the plateau, not a stretch goal. */
  stepTarget: number;
  /** Moderate-to-vigorous active minutes per day. */
  activeMinutesTarget: number;
  /** Typical workout sessions per day expected at this age. */
  sessionsPerDay: number;
  /** Healthy sleep range for guidance text. NEVER used to deduct points. */
  sleepHours: [number, number];
  /** Plain-language summary shown to the user. */
  blurb: string;
}

/**
 * The 10-18 band is defined here but NOT open for signup — see MIN_SIGNUP_AGE.
 * India's DPDP Act requires verifiable parental consent for under-18s and
 * separately prohibits tracking, behavioural monitoring and profiling of
 * children, which is most of what this app does. The band stays in the model
 * so the algorithm is complete and a youth mode can be switched on later
 * behind a proper consent flow.
 */
export const AGE_BANDS: Record<AgeBand, AgeBandMeta> = {
  youth: {
    key: 'youth',
    label: '10–17',
    minAge: 10,
    maxAge: 18,
    stepTarget: 12000,
    activeMinutesTarget: 60, // WHO: 60 min/day MVPA for ages 5-17
    sessionsPerDay: 1,
    sleepHours: [9, 11], // AASM: 9-12h (6-12yrs), 8-10h (13-18yrs)
    blurb: 'Growing bodies need more movement and much more sleep.',
  },
  adult: {
    key: 'adult',
    label: '18–29',
    minAge: 18,
    maxAge: 30,
    stepTarget: 10000, // Paluch: plateau 8-10k under 60; top of range
    activeMinutesTarget: 43, // WHO 300 min/wk upper band / 7
    sessionsPerDay: 2,
    sleepHours: [7, 9],
    blurb: 'Peak capacity — the band where two sessions a day is realistic.',
  },
  midlife: {
    key: 'midlife',
    label: '30–44',
    minAge: 30,
    maxAge: 45,
    stepTarget: 9000,
    activeMinutesTarget: 36,
    sessionsPerDay: 1,
    sleepHours: [7, 9],
    blurb: 'Consistency matters more than intensity here.',
  },
  mature: {
    key: 'mature',
    label: '45–59',
    minAge: 45,
    maxAge: 60,
    stepTarget: 8000, // still under 60: bottom of Paluch's 8-10k plateau
    activeMinutesTarget: 30,
    sessionsPerDay: 1,
    sleepHours: [7, 9],
    blurb: 'Recovery takes longer — rest days count as training.',
  },
  senior: {
    key: 'senior',
    label: '60+',
    minAge: 60,
    maxAge: null,
    stepTarget: 7000, // Paluch: plateau 6-8k at 60+
    activeMinutesTarget: 30, // WHO: same 150 min/wk, plus balance work
    sessionsPerDay: 1,
    sleepHours: [7, 8],
    blurb: 'Benefit plateaus earlier — 7,000 steps is a full day, not a low bar.',
  },
};

export const AGE_BAND_ORDER: AgeBand[] = ['youth', 'adult', 'midlife', 'mature', 'senior'];

/**
 * Signup floor. The product supports 10+ in the model, but under-18s cannot
 * register until there's a verifiable parental consent flow and minors are
 * excluded from leaderboards/profiling. Changing this number alone is NOT
 * enough to open youth signup — see PRODUCT-NOTES.md.
 */
export const MIN_SIGNUP_AGE = 18;
export const MIN_MODELLED_AGE = 10;

export function ageBandFor(age: number): AgeBand {
  const found = AGE_BAND_ORDER.find((k) => {
    const b = AGE_BANDS[k];
    return age >= b.minAge && (b.maxAge === null || age < b.maxAge);
  });
  // Under the modelled minimum, fall back to the *youngest* band, never
  // 'adult'. An under-10 should be rejected at signup by ageIsEligible(), but
  // if one ever reaches scoring, handing them an adult's targets is the one
  // genuinely unsafe outcome here.
  return found ?? 'youth';
}

export interface AgeEligibility {
  ok: boolean;
  reason?: string;
}

/** Signup gate. Kept separate from ageBandFor so scoring can never bypass it. */
export function ageIsEligible(age: number): AgeEligibility {
  if (!Number.isFinite(age) || age < MIN_MODELLED_AGE) {
    return { ok: false, reason: `StepRank is for ages ${MIN_SIGNUP_AGE} and over.` };
  }
  if (age < MIN_SIGNUP_AGE) {
    return {
      ok: false,
      reason: `StepRank is for ages ${MIN_SIGNUP_AGE} and over for now. A version for younger athletes is coming, with a parent's consent.`,
    };
  }
  if (age > 120) return { ok: false, reason: 'Please check the year you entered.' };
  return { ok: true };
}

export function ageFromBirthYear(birthYear: number, now = new Date()): number {
  return now.getFullYear() - birthYear;
}

// --- BMI ---

/**
 * Indian BMI thresholds, not the international ones. ICMR-NIN and the 2009
 * Indian physicians' consensus set overweight at 23.0 and obesity at 25.0,
 * versus 25/30 internationally, because South Asians carry more visceral fat
 * and develop diabetes and cardiovascular disease at lower BMI. Using the
 * international cutoffs for a Bengaluru-first app would misclassify a large
 * share of users.
 *
 * These thresholds exist ONLY to adjust the effort model below. The app never
 * shows a user their BMI, a category, or any judgment derived from it.
 */
export const BMI_THRESHOLDS = { underweight: 18.5, overweight: 23.0, obese: 25.0 };

export function bmiFor(heightCm: number, weightKg: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/**
 * Effort multiplier from body mass — the ONLY thing BMI is allowed to do.
 *
 * Rationale: walking 8,000 steps at 95kg is more physical work than at 60kg.
 * Ignoring that makes the leaderboard quietly unfair to heavier users, who are
 * often the ones the app most wants to keep. So a higher BMI earns slightly
 * MORE credit per step, and a lower BMI slightly less.
 *
 * Note the direction carefully. This never raises someone's target because
 * they're heavier, and never tells anyone to lose weight. Research on diet and
 * fitness tracking apps links visible weight/BMI feedback with disordered
 * eating and body-image harm, so the number stays internal. The multiplier is
 * deliberately narrow (1.00-1.10) — enough to be fair, too small to make body
 * size a strategy.
 *
 * The range is one-sided on purpose: 1.0 is the FLOOR, so BMI can only ever
 * lower a step target, never raise one. Underweight used to return 0.95, which
 * `dailyTargetFor` divides by — handing an underweight user a ~5% HIGHER step
 * target than the baseline. That is precisely the direction the whole
 * never-display-BMI rule exists to prevent: telling the person who may be
 * undernourished to walk further. Symmetry is not worth that, so the low end
 * is clamped rather than mirrored.
 */
export function effortMultiplier(heightCm?: number, weightKg?: number): number {
  if (!heightCm || !weightKg) return 1;
  const bmi = bmiFor(heightCm, weightKg);
  // No underweight branch: a below-threshold BMI scores exactly like the
  // baseline. See the note above — never raise a target off body size.
  if (bmi < BMI_THRESHOLDS.overweight) return 1.0;
  if (bmi < BMI_THRESHOLDS.obese) return 1.05;
  return 1.1;
}

// --- The ideal day ---

export interface DailyTarget {
  band: AgeBandMeta;
  steps: number;
  activeMinutes: number;
  sessions: number;
  sleepHours: [number, number];
  /** Health Points a complete, balanced day earns. The ceiling, not a floor. */
  idealHealthPoints: number;
  /**
   * Hard stop. Points stop accruing here.
   *
   * With the deviation curve gone this is the ONLY bound on a day, so it now
   * does two jobs: it keeps a huge day from being worth unlimited points, and
   * it removes the payoff for spoofing a fake 100k-step day. It is enforced in
   * scoring.ts — previously it was declared here and read by nothing.
   */
  dailyCap: number;
}

/**
 * The ideal-day budget is the same 100 points for every age band, on purpose.
 * A 65-year-old hitting 7,000 steps has had exactly as good a day as a
 * 25-year-old hitting 10,000, and should score the same. Age changes what the
 * target IS, never what a good day is worth. Otherwise older users can never
 * compete, and the age bands would be cosmetic.
 */
export function dailyTargetFor(age: number, heightCm?: number, weightKg?: number): DailyTarget {
  const band = AGE_BANDS[ageBandFor(age)];
  const effort = effortMultiplier(heightCm, weightKg);

  const ideal = PERFECT_DAY;

  return {
    band,
    steps: Math.round(band.stepTarget / effort), // heavier user reaches target in fewer steps
    activeMinutes: band.activeMinutesTarget,
    sessions: band.sessionsPerDay,
    sleepHours: band.sleepHours,
    idealHealthPoints: ideal,
    dailyCap: Math.round(ideal * DAILY_CAP_MULTIPLE),
  };
}

/** Human-readable guidance for the ideal day. No numbers about the user's body. */
export function idealDayBlurb(t: DailyTarget): string {
  const [lo, hi] = t.sleepHours;
  const session = t.sessions === 1 ? '1 workout' : `${t.sessions} workouts`;
  return `${t.steps.toLocaleString()} steps · ${session} · ${lo}–${hi}h sleep`;
}
