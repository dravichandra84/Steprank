import { MealPost, Pillar, WorkoutSession } from '../types';
import { POINTS } from './points';
import {
  MEALS,
  MONTHS,
  MONTH_LENGTHS,
  MOCK_TODAY,
  SESSIONS,
  SLEEP,
  fmtSleep,
} from './mockData';

/**
 * A dated, timestamped record of how a day's Health Points were earned.
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 * The app could say what you scored but never when or from what. Only
 * `SESSIONS` (4 days) and `MEALS` (2 days) carried real timestamps, sleep had
 * exactly one dated night, and `last7Nights` is keyed by weekday name with no
 * dates at all. Meanwhile the MONTHS generator computes a full DayScore for
 * every one of the 365 days and used to throw them away at the month boundary.
 * It keeps them now, and this file turns them into a readable history.
 *
 * ── NOT A FEED ────────────────────────────────────────────────────────────
 * docs/SPEC.md cut the social feed on purpose, to avoid a moderation
 * obligation. This is the user's own private history of their own activity —
 * a different object, with no other people in it and nothing to moderate. If
 * anyone else's activity ever appears here, that decision has been reversed by
 * accident.
 */

export type DayActivityKind = 'workout' | 'meal' | 'sleep' | 'nap' | 'steps';

export interface DayActivity {
  id: string;
  /** ISO local, e.g. '2026-08-16T06:40:00'. */
  at: string;
  kind: DayActivityKind;
  /** Colour-codes the row — see POINTS[pillar].color. */
  pillar: Pillar;
  label: string;
  detail?: string;
  points: number;
  /** Verified by the app rather than merely reported. */
  verified: boolean;
}

export interface DayEntry {
  /** YYYY-MM-DD */
  date: string;
  activities: DayActivity[];
  heart: number;
  mind: number;
  soul: number;
  total: number;
  /** True when the daily cap trimmed the raw total. */
  capped: boolean;
}

/** Deterministic jitter, so timestamps are stable across reloads. */
function seeded(n: number): () => number {
  let a = n >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (date: string, h: number, m: number) =>
  `${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;

/** Split a day's Heart points across one or two plausible movement blocks. */
function heartActivities(date: string, heart: number, steps: number, r: () => number): DayActivity[] {
  if (heart <= 0) return [];

  // A big day is usually two outings rather than one enormous one.
  const twoBlocks = steps > 9000 && r() < 0.6;
  const morningShare = twoBlocks ? 0.55 + r() * 0.15 : 1;

  const blocks: DayActivity[] = [];
  const mh = 6 + Math.floor(r() * 3);
  blocks.push({
    id: `${date}-move-am`,
    at: iso(date, mh, Math.floor(r() * 60)),
    kind: 'steps',
    pillar: 'heart',
    label: twoBlocks ? 'Morning walk' : 'Everyday movement',
    detail: `${Math.round(steps * morningShare).toLocaleString()} steps`,
    points: Math.round(heart * morningShare),
    verified: true,
  });

  if (twoBlocks) {
    const eh = 17 + Math.floor(r() * 4);
    blocks.push({
      id: `${date}-move-pm`,
      at: iso(date, eh, Math.floor(r() * 60)),
      kind: 'steps',
      pillar: 'heart',
      label: 'Evening walk',
      detail: `${Math.round(steps * (1 - morningShare)).toLocaleString()} steps`,
      points: heart - Math.round(heart * morningShare),
      verified: true,
    });
  }
  return blocks;
}

/**
 * The most recent `limit` days, newest first.
 *
 * Real fixtures win: where `SESSIONS` or `MEALS` have an entry for a date,
 * they are used verbatim, so the four authored workouts and the meal history
 * stay authoritative for the days they cover. Everything else is synthesised
 * from the same seeded generator that produced the score, so the timestamps
 * cannot contradict the points.
 */
export function recentDays(limit = 14): DayEntry[] {
  const out: DayEntry[] = [];

  // Walk the generator's days backwards from the current (partial) month.
  for (let mi = MONTHS.length - 1; mi >= 0 && out.length < limit; mi--) {
    const month = MONTHS[mi];
    const monthNo = String(mi + 1).padStart(2, '0');

    for (let d = month.dayRecords.length - 1; d >= 0 && out.length < limit; d--) {
      const rec = month.dayRecords[d];
      const date = `2026-${monthNo}-${String(rec.dayOfMonth).padStart(2, '0')}`;
      const r = seeded(mi * 100 + rec.dayOfMonth);
      const activities: DayActivity[] = [];

      // ── HEART ─────────────────────────────────────────────────────────
      const workouts = SESSIONS.filter((s) => s.startedAt.startsWith(date));
      if (workouts.length > 0) {
        for (const w of workouts) activities.push(workoutActivity(w, rec.score.heart, workouts.length));
      } else {
        activities.push(...heartActivities(date, rec.score.heart, rec.steps, r));
      }

      // ── SOUL ──────────────────────────────────────────────────────────
      const meals = MEALS.filter((m) => m.loggedAt.startsWith(date));
      if (meals.length > 0) {
        for (const m of meals) activities.push(mealActivity(m));
      } else {
        for (let i = 0; i < rec.mealsLogged; i++) {
          const h = i === 0 ? 8 : 13;
          activities.push({
            id: `${date}-meal-${i}`,
            at: iso(date, h, Math.floor(r() * 50)),
            kind: 'meal',
            pillar: 'soul',
            label: i === 0 ? 'Breakfast' : 'Lunch',
            detail: 'Photographed in app',
            points: Math.round(rec.score.soul / Math.max(1, rec.mealsLogged)),
            verified: true,
          });
        }
      }

      // ── MIND ──────────────────────────────────────────────────────────
      // The night that ENDED on this date, so it reads in the order it was
      // lived: you wake, you move, you eat.
      if (rec.score.mind > 0) {
        const isToday = date === MOCK_TODAY;
        const minutes = isToday ? SLEEP.lastNight.totalMinutes : 360 + Math.floor(r() * 120);
        const wake = isToday ? SLEEP.lastNight.wakeTime : `0${5 + Math.floor(r() * 3)}:${String(Math.floor(r() * 60)).padStart(2, '0')}`;
        activities.push({
          id: `${date}-sleep`,
          at: iso(date, Number(wake.slice(0, 2)), Number(wake.slice(3, 5))),
          kind: 'sleep',
          pillar: 'mind',
          label: `Slept ${fmtSleep(minutes)}`,
          detail: `Bedtime consistency ${rec.sleepConsistency}%`,
          points: rec.score.mind,
          verified: true,
        });
      }

      // An occasional afternoon nap. Flat-scored — see NAP_POINTS in scoring.
      if (r() < 0.12) {
        activities.push({
          id: `${date}-nap`,
          at: iso(date, 14, Math.floor(r() * 55)),
          kind: 'nap',
          pillar: 'mind',
          label: 'Nap',
          detail: `${25 + Math.floor(r() * 40)}m`,
          points: 2,
          verified: true,
        });
      }

      // ── RECONCILE ──────────────────────────────────────────────────────
      // Each pillar's rows must add up to what that pillar actually scored.
      // Two things would otherwise break it: authored fixtures carry their own
      // points (the meal fixtures say 5 each regardless of what the day
      // scored), and the daily cap trims the total below the sum of its parts.
      // A history whose rows don't add up to its own header is worse than no
      // history — same reasoning as the pillar split on MY_HEALTH.
      reconcile(activities, 'heart', rec.score.heart, rec.score.raw, rec.score.total);
      reconcile(activities, 'soul', rec.score.soul, rec.score.raw, rec.score.total);
      reconcile(activities, 'mind', rec.score.mind, rec.score.raw, rec.score.total);

      activities.sort((a, b) => a.at.localeCompare(b.at));

      out.push({
        date,
        activities,
        heart: rec.score.heart,
        mind: rec.score.mind,
        soul: rec.score.soul,
        total: rec.score.total,
        capped: rec.score.capped,
      });
    }
  }

  return out;
}

/**
 * Scale one pillar's rows so they sum to what the pillar earned.
 *
 * `scale` folds in the daily cap: when the cap bit, every pillar contributed
 * proportionally less than its raw figure, exactly as the month's pillar split
 * does. Unverified rows are left at zero — they earned nothing and must not be
 * handed a share.
 */
function reconcile(
  activities: DayActivity[],
  pillar: Pillar,
  pillarPoints: number,
  raw: number,
  total: number
): void {
  const scale = raw > 0 ? total / raw : 0;
  const earned = Math.round(pillarPoints * scale);
  const rows = activities.filter((a) => a.pillar === pillar && a.verified);
  if (rows.length === 0) return;

  const weights = rows.map((a) => Math.max(a.points, 1));
  const sum = weights.reduce((n, w) => n + w, 0);

  let handed = 0;
  rows.forEach((a, i) => {
    // The last row takes the remainder, so rounding can never lose a point.
    a.points = i === rows.length - 1 ? earned - handed : Math.round((earned * weights[i]) / sum);
    handed += a.points;
  });

  for (const a of activities) if (a.pillar === pillar && !a.verified) a.points = 0;
}

function workoutActivity(w: WorkoutSession, dayHeart: number, count: number): DayActivity {
  const mins = Math.round(w.durationSec / 60);
  const bits = [`${w.distanceKm} km`, `${mins}m`];
  if (w.avgHeartRate) bits.push(`${w.avgHeartRate} bpm avg`);
  return {
    id: w.id,
    at: w.startedAt,
    kind: 'workout',
    pillar: 'heart',
    label: w.type === 'walk' ? 'Walk' : w.type === 'run' ? 'Run' : 'Ride',
    detail: bits.join(' · '),
    points: Math.round(dayHeart / count),
    verified: w.status === 'verified',
  };
}

function mealActivity(m: MealPost): DayActivity {
  return {
    id: m.id,
    at: m.loggedAt,
    kind: 'meal',
    pillar: 'soul',
    label: m.label,
    detail:
      m.verification.verdict === 'verified'
        ? 'Photographed in app'
        : m.verification.reason ?? 'Not counted',
    points: m.points,
    verified: m.verification.verdict === 'verified',
  };
}

/**
 * Yesterday's total against the day before, and today's against yesterday.
 *
 * ── WHY THIS DIDN'T EXIST ─────────────────────────────────────────────────
 * The app had month-over-month (`monthMomentum`) and nothing at all below it.
 * A history that lists 119, 98, 109, 84 tells you what happened; it never says
 * whether you are going up. Day-to-day is the shortest feedback loop the
 * product has, and it was the one window with no comparison in it.
 *
 * ── ONLY GAINS, SAME AS THE MONTH ─────────────────────────────────────────
 * `monthMomentum` renders nothing on a down month rather than a grey arrow,
 * because a habit app that reports every dip is a habit app people stop
 * opening. The same rule binds here: `up` is null unless it is genuinely up.
 *
 * Today is compared honestly or not at all — a partial day is always "down" on
 * a finished one, which would be a lie by 9am — so a day still being lived is
 * only ever compared once it has actually passed yesterday.
 */
export function dayMomentum(days: DayEntry[], index: number): number | null {
  const day = days[index];
  const prev = days[index + 1];
  if (!day || !prev || prev.total <= 0) return null;
  const delta = day.total - prev.total;
  return delta > 0 ? delta : null;
}
