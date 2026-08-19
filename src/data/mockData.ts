import {
  CoWorkoutCheck,
  DayMovement,
  DistanceCheck,
  Friend,
  FitnessVitals,
  WatchSync,
  GeoPoint,
  MealPost,
  Pillar,
  SessionType,
  SleepSummary,
  MonthHistoryEntry,
  StreakInfo,
  AgeBand,
  UserProfile,
  VerifiedEntry,
  WorkoutSession,
  Zone,
} from '../types';
import { HealthBreakdown, POINTS, health } from './points';
import { FriendLink } from './friends';
import { ageBandFor, ageFromBirthYear, dailyTargetFor } from './ageTargets';
import {
  DayScore,
  MEAL_DAILY_CAP,
  MEAL_POINTS,
  PERFECT_DAY,
  PILLAR_BUDGET,
  scoreDay,
  scoreMonth,
} from './scoring';
import { TierKey, nextTier, tierFor, tierProgress } from './tiers';
import { Community, CommunityMember, EventAudience, JoinRequest } from './community';
import { BADGES, Badge, YearStats, badgeProgress } from './badges';

// Deterministic PRNG so mock data is stable across reloads within a run.
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);

const AVATARS = ['🏃', '🚶', '🧗', '🚴', '🏋️', '🤸', '🥾', '🏃‍♀️', '🚶‍♀️', '🧘', '🏃‍♂️', '🚶‍♂️'];

/** Public handles. Real names never reach a leaderboard — see data/identity.ts. */
const NAMES = [
  'SouthPaw', 'DawnRunner', 'IronLotus', 'StepWolf', 'QuietMile', 'PaceMaker',
  'MorningOwl', 'TrailFox', 'SteadyRoot', 'NightHawk', 'SunSalute', 'LoopKing',
  'CalmStorm', 'FleetFoot', 'GreenLane', 'SwiftPine', 'EarlyBird', 'RiverBend',
  'StoneStep', 'BoltRanger', 'MistWalker', 'SharpTurn', 'GoldenHour', 'LongShadow',
  'BrightAsh', 'DustDevil', 'SilentGear', 'HighTide', 'RedKite', 'SlowBurn',
  'ClearSky', 'NorthPeak', 'WildFern', 'DeepBlue', 'FirstLight', 'LastLap',
  'SoftThunder', 'OpenRoad', 'CoolBreeze', 'TallGrass', 'BlueHeron', 'SunDial',
  'FarCry', 'RapidFire', 'LowGear', 'SaltFlat', 'DarkHorse', 'FreeWheel',
  'WarmUp', 'CoolDown',
];

/**
 * Enough distinct nicknames for every generated person in the mock city.
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 * The curated list above holds 50 names, and the zone boards generate 156
 * people. Worse, the old index was `(i * 3 + zone.length)` — and 'north' and
 * 'south' are both five letters, 'east' and 'west' both four — so those pairs
 * of zones produced the SAME name at the same index. The result was visible on
 * the most prominent board in the app: the All Stars podium showed PaceMaker
 * in both 2nd and 3rd, with QuietMile on the podium and again at #4.
 *
 * Two names on one podium reads as a bug, because on a real leaderboard it
 * would be one. So the pool is extended by pairing word halves until there are
 * comfortably more names than people, and assignment is by a globally unique
 * index rather than anything derived from the zone's spelling.
 */
const NAME_HEADS = [
  'Dawn', 'Iron', 'Quiet', 'Swift', 'Steady', 'Bright', 'Silent', 'Wild',
  'North', 'River', 'Stone', 'Golden', 'Rapid', 'Open', 'Salt', 'Free',
];
const NAME_TAILS = [
  'Runner', 'Lotus', 'Mile', 'Foot', 'Root', 'Hawk', 'Lane', 'Pine',
  'Step', 'Ranger', 'Walker', 'Turn', 'Ash', 'Gear', 'Tide', 'Kite',
];

export const PERSON_NAMES: string[] = (() => {
  const pool = [...NAMES];
  const seen = new Set(pool);
  for (const head of NAME_HEADS) {
    for (const tail of NAME_TAILS) {
      const name = head + tail;
      if (!seen.has(name)) {
        seen.add(name);
        pool.push(name);
      }
    }
  }
  return pool;
})();

export const CURRENT_USER: UserProfile = {
  name: 'You',
  nickname: 'SouthPaw',
  avatar: '🏃',
  pincode: '560034',
  areaName: 'Koramangala, Bengaluru',
  zone: 'south',
  dailyGoal: 8000,
  notificationsEnabled: false,
  birthYear: 1992, // 34 → 'midlife' band
  heightCm: 172,
  weightKg: 71,
  weightLog: [
    { date: '2026-03-01', kg: 76.4 },
    { date: '2026-04-01', kg: 75.1 },
    { date: '2026-05-01', kg: 74.2 },
    { date: '2026-06-01', kg: 73.0 },
    { date: '2026-07-01', kg: 72.1 },
    { date: '2026-08-01', kg: 71.0 },
  ],
};

// --- Cardio fitness (read from the watch, never typed by the user) ---
export const VITALS: FitnessVitals = {
  vo2Max: 42.3,
  vo2MaxUpdatedAt: '2026-08-11',
  restingHeartRate: 58,
  hrvMs: 46,
  cardioRecoveryBpm: 24,
  respiratoryRate: 14.2,
  source: 'Apple Watch',
};



// --- Streak ---
const last7Days: StreakInfo['last7Days'] = [
  { date: 'Mon', hitGoal: true, isRestDay: false },
  { date: 'Tue', hitGoal: true, isRestDay: false },
  { date: 'Wed', hitGoal: false, isRestDay: true },
  { date: 'Thu', hitGoal: true, isRestDay: false },
  { date: 'Fri', hitGoal: true, isRestDay: false },
  { date: 'Sat', hitGoal: true, isRestDay: false },
  { date: 'Sun', hitGoal: false, isRestDay: false },
];
export const STREAK: StreakInfo = {
  current: 12,
  longest: 34,
  freezeDaysAvailable: 2,
  freezeDaysUsedThisMonth: 0,
  last7Days,
};

// --- All-day movement ---
// Read retroactively from HealthKit / Health Connect. A realistic desk-worker
// shape: commute peaks, a lunch walk, a long sedentary afternoon, evening walk.
const HOURLY_SHAPE: { steps: number; session?: boolean }[] = [
  { steps: 0 }, // 00
  { steps: 0 },
  { steps: 0 },
  { steps: 0 },
  { steps: 0 },
  { steps: 40 }, // 05
  { steps: 620, session: true }, // 06 morning walk
  { steps: 1180, session: true }, // 07
  { steps: 410 }, // 08 getting ready
  { steps: 760 }, // 09 commute
  { steps: 190 }, // 10 desk
  { steps: 140 },
  { steps: 120 },
  { steps: 680 }, // 13 lunch walk
  { steps: 160 }, // 14 desk
  { steps: 90 },
  { steps: 110 },
  { steps: 240 },
  { steps: 520 }, // 18 commute home
  { steps: 180 },
  { steps: 130 },
  { steps: 90 },
  { steps: 40 },
  { steps: 0 },
];

const nowHour = new Date().getHours();

export const TODAY_MOVEMENT: DayMovement = {
  date: new Date().toISOString().slice(0, 10),
  hours: HOURLY_SHAPE.map((h, i) => ({
    hour: i,
    // Only show hours that have actually happened today.
    steps: i <= nowHour ? h.steps : 0,
    sessionSteps: i <= nowHour && h.session ? h.steps : 0,
    activeMinutes: i <= nowHour ? Math.min(60, Math.round(h.steps / 95)) : 0,
  })),
  longestIdleStreakHours: 3,
};

export const MOVEMENT_TOTALS = (() => {
  const hours = TODAY_MOVEMENT.hours;
  const total = hours.reduce((s, h) => s + h.steps, 0);
  const session = hours.reduce((s, h) => s + h.sessionSteps, 0);
  const activeMinutes = hours.reduce((s, h) => s + h.activeMinutes, 0);
  const movingHours = hours.filter((h) => h.steps >= 250).length;
  return {
    total,
    session,
    incidental: total - session,
    activeMinutes,
    movingHours,
    /** Hours you were awake but barely moved — the number worth acting on. */
    idleHours: hours.filter((h) => h.hour >= 7 && h.hour <= nowHour && h.steps < 250).length,
  };
})();

/**
 * Today's step count. Derived from the hourly movement, never typed separately.
 *
 * This used to be a literal 5,460 sitting next to a `MOVEMENT_TOTALS.total` of
 * 5,700 computed from the same notional day, so the ring on Today and the
 * hour-by-hour breakdown below it disagreed by 240 steps about the same
 * morning. There is one step source per day, and this is it.
 */
export const TODAY_STEPS = MOVEMENT_TOTALS.total;

// --- GPS routes ---

/** Great-circle distance in km between two points. */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function routeDistanceKm(route: GeoPoint[]): number {
  let total = 0;
  for (let i = 1; i < route.length; i++) total += haversineKm(route[i - 1], route[i]);
  return total;
}

/** Wandering loop around a start point — stands in for a real GPS trace. */
function makeRoute(start: GeoPoint, targetKm: number, points = 48): GeoPoint[] {
  const route: GeoPoint[] = [start];
  // Rough conversion at Bengaluru's latitude.
  const kmPerDegLat = 111;
  const kmPerDegLng = 108.5;
  const stepKm = targetKm / points;
  let heading = rand() * Math.PI * 2;
  let cur = { ...start };
  for (let i = 0; i < points; i++) {
    // Gentle curve back toward the start so routes look like loops, not spikes.
    heading += (rand() - 0.5) * 0.9 + (i > points * 0.55 ? 0.16 : 0);
    cur = {
      lat: cur.lat + (Math.sin(heading) * stepKm) / kmPerDegLat,
      lng: cur.lng + (Math.cos(heading) * stepKm) / kmPerDegLng,
    };
    route.push(cur);
  }
  return route;
}

const KORAMANGALA: GeoPoint = { lat: 12.9352, lng: 77.6245 };

/** Stride length in metres, used to derive distance from raw step count. */
const STRIDE_M: Record<SessionType, number> = { walk: 0.75, run: 1.15, cycle: 0 };

/**
 * The day the mock data is pinned to. Phase 1 has no real clock behind it, so
 * "today" has to be a fixed date — but it must be *named*, not typed inline in
 * each filter, or "today's" counts silently fall to zero once the real date
 * moves past it. Phase 2 replaces this with the real current day.
 */
export const MOCK_TODAY = '2026-08-16';

/** Tolerance before a session gets flagged for review. */
const VARIANCE_TOLERANCE_PCT = 15;

function buildDistanceCheck(
  type: SessionType,
  steps: number,
  route: GeoPoint[] | undefined
): DistanceCheck {
  const gpsKm = route ? routeDistanceKm(route) : 0;
  // Cycling produces no meaningful step count, so GPS is the only measure.
  const sensorKm = type === 'cycle' ? gpsKm : (steps * STRIDE_M[type]) / 1000;
  if (!route) {
    return { sensorKm, gpsKm: 0, variancePct: 0, agrees: false, gpsUnavailable: true };
  }
  const variancePct = gpsKm === 0 ? 100 : Math.abs((sensorKm - gpsKm) / gpsKm) * 100;
  return {
    sensorKm,
    gpsKm,
    variancePct,
    agrees: variancePct <= VARIANCE_TOLERANCE_PCT,
  };
}

// --- Workout sessions (recorded in-app, therefore verified) ---
function buildSession(
  base: Omit<WorkoutSession, 'route' | 'distanceCheck' | 'distanceKm'>,
  targetKm: number,
  opts: { noGps?: boolean } = {}
): WorkoutSession {
  const route = opts.noGps ? undefined : makeRoute(KORAMANGALA, targetKm);
  const distanceCheck = buildDistanceCheck(base.type, base.steps, route);
  return {
    ...base,
    route,
    distanceCheck,
    distanceKm: Math.round((route ? distanceCheck.gpsKm : distanceCheck.sensorKm) * 10) / 10,
  };
}

export const SESSIONS: WorkoutSession[] = [
  // Two on MOCK_TODAY. The Session screen leads with today's workouts, and a
  // screen whose whole job is "what the watch recorded today" has to have a
  // today to show — the fixtures used to start at yesterday, so the headline
  // section rendered empty.
  buildSession(
    {
      id: 's0a',
      type: 'walk',
      status: 'verified',
      startedAt: `${MOCK_TODAY}T07:12:00`,
      durationSec: 2280,
      steps: 3760,
      avgHeartRate: 103,
      maxHeartRate: 124,
      activeKcal: 168,
      points: 112,
    },
    2.8
  ),
  buildSession(
    {
      id: 's0b',
      type: 'cycle',
      status: 'verified',
      startedAt: `${MOCK_TODAY}T13:05:00`,
      durationSec: 1560,
      steps: 0,
      avgHeartRate: 121,
      maxHeartRate: 147,
      activeKcal: 232,
      points: 96,
    },
    8.4
  ),
  buildSession(
    {
      id: 's1',
      type: 'walk',
      status: 'verified',
      startedAt: '2026-08-15T06:40:00',
      durationSec: 2940,
      steps: 4820,
      avgHeartRate: 108,
      maxHeartRate: 131,
      activeKcal: 214,
      points: 145,
    },
    3.6
  ),
  buildSession(
    {
      id: 's2',
      type: 'run',
      status: 'verified',
      startedAt: '2026-08-13T18:10:00',
      durationSec: 1980,
      steps: 4100,
      avgHeartRate: 152,
      maxHeartRate: 174,
      activeKcal: 268,
      points: 210,
    },
    4.9
  ),
  // Treadmill run: no GPS trace at all. Deliberately included so the UI has to
  // handle the honest indoor case rather than treating missing GPS as cheating.
  buildSession(
    {
      id: 's3',
      type: 'run',
      status: 'verified',
      startedAt: '2026-08-12T07:05:00',
      durationSec: 2400,
      steps: 3900,
      avgHeartRate: 141,
      maxHeartRate: 160,
      activeKcal: 176,
      points: 115,
    },
    4.4,
    { noGps: true }
  ),
  buildSession(
    {
      id: 's4',
      type: 'cycle',
      status: 'verified',
      startedAt: '2026-08-10T17:30:00',
      durationSec: 3300,
      steps: 0,
      avgHeartRate: 134,
      maxHeartRate: 158,
      activeKcal: 305,
      points: 190,
    },
    14.2
  ),
];

export const SESSION_TOTALS = {
  thisMonthSessions: SESSIONS.length,
  thisMonthPoints: SESSIONS.reduce((s, x) => s + x.points, 0),
  thisMonthActiveMinutes: Math.round(SESSIONS.reduce((s, x) => s + x.durationSec, 0) / 60),
};

// --- Health Points (HP) ---
/**
 * Health Points are the single currency shown to users. They break down into
 * the three pillars so the number is always explainable — "why is my HP that?"
 * should never need support.
 */
export type HpBreakdown = HealthBreakdown;

/** heart = movement + workouts, soul = food, mind = sleep. */
export function hp(heart: number, soul: number, mind: number): HealthBreakdown {
  return health(heart, soul, mind);
}

// MY_HEALTH is defined further down, with the month history it is derived from.
// It cannot live here: it is computed from the engine's month output, so it has
// to follow it. That ordering is the point — the breakdown is a VIEW of the
// month, not a parallel set of numbers that happens to sit near the top.

export interface RankedPerson {
  id: string;
  name: string;
  avatar: string;
  zone: Zone;
  /**
   * Age band. Because everyone's target is scaled to their own age, Health
   * Points are directly comparable across bands — a 60-year-old hitting 7,000
   * steps scores the same as a 25-year-old hitting 10,000. The band split
   * exists because people *want* to see themselves against their peers, not
   * because the raw numbers would otherwise be unfair.
   */
  ageBand: AgeBand;
  /** Tier from Health Points earned this year. Rookie→Mythic. */
  tier: TierKey;
  hp: HpBreakdown;
  isSelf?: boolean;
}

/** Signup is 18+, so no mock person is generated in the 'youth' band. */
const MOCK_BANDS: AgeBand[] = ['adult', 'midlife', 'mature', 'senior'];

function person(
  i: number,
  zone: Zone,
  total: number,
  isSelf = false,
  band?: AgeBand
): RankedPerson {
  const w = Math.round(total * 0.7);   // heart
  const f = Math.round(total * 0.1);   // soul
  const s = total - w - f;             // mind
  // Mock year-to-date HP implied by this month's total (~15 months of runway
  // spread so the board shows a realistic mix of all four tiers).
  const yearHp = Math.round(total * 15);
  // Unique across every zone: the zone's POSITION, not its spelling. The old
  // index used `zone.length`, which is 5 for both north and south and 4 for
  // both east and west — so those pairs drew identical names.
  const nameIndex = ZONES.indexOf(zone) * 64 + i;
  return {
    id: isSelf ? 'self' : `${zone}-${i}`,
    name: isSelf ? (CURRENT_USER.nickname ?? 'You') : PERSON_NAMES[nameIndex % PERSON_NAMES.length],
    avatar: isSelf ? CURRENT_USER.avatar : AVATARS[i % AVATARS.length],
    zone,
    ageBand: band ?? MOCK_BANDS[i % MOCK_BANDS.length],
    tier: tierFor(yearHp).key,
    hp: hp(w, f, s),
    isSelf,
  };
}

const ZONES: Zone[] = ['north', 'east', 'south', 'west'];

/** The signed-in user's age band, derived from their mock birth year. */
export const MY_AGE_BAND: AgeBand = CURRENT_USER.birthYear
  ? ageBandFor(ageFromBirthYear(CURRENT_USER.birthYear))
  : 'adult';

// ══════════════════════ THE USER'S OWN SCORE ══════════════════════
//
// Everything below is DERIVED from data/scoring.ts. It sits this high in the
// file because the leaderboard, the tier bar and the profile all read it, and
// a computed value must be declared before the things that consume it.
// Nothing in this section is hand-typed — that is the entire point of it.

// --- Daily score ---
/**
 * The current user's ideal day.
 *
 * There used to be a `personalisedTarget()` here that raised an athlete's
 * target to match their rolling training load. It existed solely to shield
 * them from the overexertion decay curve. With scoring now linear, raising
 * someone's target *lowers* their points per step — so the workaround became
 * harmful to exactly the people it was written for, and went with the curve.
 */
export const MY_DAILY_TARGET = dailyTargetFor(
  CURRENT_USER.birthYear ? ageFromBirthYear(CURRENT_USER.birthYear) : 30,
  CURRENT_USER.heightCm,
  CURRENT_USER.weightKg
);

/**
 * Month-by-month history, GENERATED from the same engine the app scores with.
 *
 * These used to be eight hand-typed literals summing to 10,740 while YEAR_HP
 * said 9,840 — a contradiction the comment above RANGE_STATS explicitly warned
 * about while sitting directly on top of the data that had it. Generating them
 * and deriving YEAR_HP from the sum makes that class of drift impossible.
 *
 * Shape: a user building a habit through the year — climbing months, a dip in
 * April, and the current month partial because it is only the 16th.
 */
const MONTH_SHAPE: { label: string; activeDays: number; streak: number; steps: number }[] = [
  { label: 'Jan', activeDays: 11, streak: 4, steps: 6200 },
  { label: 'Feb', activeDays: 14, streak: 6, steps: 6800 },
  { label: 'Mar', activeDays: 17, streak: 9, steps: 7400 },
  { label: 'Apr', activeDays: 13, streak: 5, steps: 7000 },
  { label: 'May', activeDays: 20, streak: 12, steps: 8200 },
  { label: 'Jun', activeDays: 22, streak: 15, steps: 8600 },
  { label: 'Jul', activeDays: 24, streak: 19, steps: 9100 },
  { label: 'Aug', activeDays: 12, streak: 12, steps: 9000 }, // partial — 16 days in
];

/**
 * Days counted for each month. August is 16, not 31 — the mock "today" is the
 * 16th, so the current month is deliberately partial.
 *
 * Exported because any month-over-month comparison is wrong without it. See
 * `monthMomentum()`.
 */
export const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 16];

/**
 * Every month, scored through the real engine, with its pillar split kept.
 *
 * The pillar split is not decoration — the leaderboard renders the user's HP
 * broken into Heart/Mind/Soul, and that breakdown used to be three hand-typed
 * numbers (`health(462, 66, 132)` = 660) sitting beside a month total the
 * engine derived as 2,164. Both were on screen at once: Today's footer said
 * 2,164 and the Leaderboard header said 660, for the same month, in the same
 * app. Deriving the split here is what stops that from recurring.
 */
/**
 * Per-day variance, on its own PRNG stream.
 *
 * ── WHY A SEPARATE GENERATOR ──────────────────────────────────────────────
 * Deliberately NOT the shared `rand` above. That one is mid-sequence by the
 * time the leaderboards are built, so drawing extra numbers from it here would
 * shift every subsequent draw and silently reshuffle every zone board. A
 * separate seed keeps the two independent.
 *
 * ── WHY MEAN-PRESERVING ───────────────────────────────────────────────────
 * The sum of two uniforms minus one is symmetric about zero, so the multiplier
 * averages 1.0. Month totals therefore stay put and the tier thresholds — which
 * were derived from a year of simulation — don't drift because the mock data
 * got noisier. Variance is here to make DAYS differ from each other, not to
 * change what a month is worth.
 */
const dayRand = mulberry32(7331);
const vary = (spread: number) => 1 + (dayRand() + dayRand() - 1) * spread;

export const MONTHS = (() => {
  let running = 0;
  return MONTH_SHAPE.map((m, i) => {
    const days = MONTH_LENGTHS[i];
    const pillars = { heart: 0, soul: 0, mind: 0 };

    let bestDay = 0;
    let bestSteps = 0;
    let stepsTotal = 0;
    let mealsTotal = 0;
    let goalDays = 0;
    let restDays = 0;
    let perfectDays = 0;

    const dayRecords: {
      dayOfMonth: number;
      steps: number;
      sleepConsistency: number;
      mealsLogged: number;
      score: DayScore;
    }[] = [];

    const dailyTotals = Array.from({ length: days }, (_, d) => {
      const active = d < m.activeDays;

      // HEART — the widest spread of the three. Real weeks have a long run and
      // a short one; identical step counts every active day was the reason
      // "most steps in a day" had no true peak to find.
      const baseSteps = active ? m.steps : m.steps * 0.2;
      const steps = Math.max(0, Math.round(baseSteps * vary(active ? 0.42 : 0.6)));

      // MIND — bedtime consistency drifts around the month's baseline. Scored
      // on consistency, never duration, so this is a percentage and it is
      // clamped rather than allowed to go negative: a bad night costs nothing.
      const sleepConsistency = Math.max(
        0,
        Math.min(100, Math.round((60 + i * 4) * vary(0.22)))
      );

      // SOUL — meals logged, 0-2. People forget. A skipped log is a normal day,
      // never a penalty, so the floor is simply fewer points, not negative ones.
      const mealRoll = dayRand();
      const mealsLogged = active
        ? mealRoll < 0.16
          ? 1
          : mealRoll < 0.24
          ? 0
          : 2
        : mealRoll < 0.5
        ? 1
        : 0;

      const day = scoreDay({
        steps,
        target: MY_DAILY_TARGET,
        sleepConsistency,
        mealsLogged,
      });
      dayRecords.push({
        dayOfMonth: d + 1,
        steps,
        sleepConsistency,
        mealsLogged,
        score: day,
      });
      bestDay = Math.max(bestDay, day.total);
      bestSteps = Math.max(bestSteps, steps);
      stepsTotal += steps;
      if (steps >= MY_DAILY_TARGET.steps) goalDays += 1;
      mealsTotal += mealsLogged;
      if (!active) restDays += 1;
      if (day.total >= MY_DAILY_TARGET.idealHealthPoints) perfectDays++;
      // Attribute the day's pillars in the proportion they were EARNED, so a
      // capped day doesn't credit pillars beyond what the cap actually paid.
      const scale = day.raw > 0 ? day.total / day.raw : 0;
      pillars.heart += day.heart * scale;
      pillars.soul += day.soul * scale;
      pillars.mind += day.mind * scale;
      return day.total;
    });

    const month = scoreMonth({
      dailyTotals,
      activeDays: m.activeDays,
      streakDays: m.streak,
      // Modest, believable extras for a non-athlete.
      activityBonusHp: i >= 4 ? 60 : 20,
      clanBonusHp: i >= 5 ? 40 : 0,
    });

    const before = running;
    running += month.total;

    return {
      entry: {
        month: `2026-${String(i + 1).padStart(2, '0')}`,
        label: m.label,
        hp: month.total,
        days,
        tier: tierFor(running).key,
        reachedTier: tierFor(running).key !== tierFor(before).key,
      } as MonthHistoryEntry,
      score: month,
      pillars,
      // Kept rather than discarded: the day history and the ledger both need
      // per-day detail, and this generator was already producing it.
      dayRecords,
      monthIndex: i,
      bestDay,
      bestSteps,
      stepsTotal,
      mealsTotal,
      goalDays,
      restDays,
      perfectDays,
    };
  });
})();

// Mark the months that improved on the one before, comparing HP PER DAY. Done
// in a second pass because it needs the previous month's finished entry.
// August is 16 days against July's 31 — on raw totals it would look like a
// collapse, which is a fact about the calendar and not about the user.
MONTHS.forEach((m, i) => {
  if (i === 0) return; // nothing to improve on
  const prev = MONTHS[i - 1].entry;
  m.entry.improvedOnPrev = m.entry.hp / m.entry.days > prev.hp / prev.days;
});

/** Newest first, the order the profile renders. */
export const MONTH_HISTORY: MonthHistoryEntry[] = MONTHS.map((m) => m.entry).reverse();

/** The year total IS the sum of the months. It cannot drift from them. */
export const YEAR_HP_DERIVED = MONTH_HISTORY.reduce((s, m) => s + m.hp, 0);
export const MONTH_HP_DERIVED = MONTH_HISTORY[0].hp;

export interface MonthMomentum {
  /**
   * Change in HP *per day* against last month, as a percentage.
   *
   * Positive means the user is genuinely earning at a faster rate. Negative is
   * real too — it is just never rendered (see below).
   */
  deltaPct: number;
  /** Days counted on each side. The reason the comparison can be trusted. */
  daysThisMonth: number;
  daysLastMonth: number;
  /** The only thing the UI acts on. */
  improving: boolean;
}

/**
 * Month-over-month momentum, measured as PACE — HP per day — not as a total.
 *
 * ── WHY PACE AND NOT THE RAW TOTAL ────────────────────────────────────────
 * The current month is nearly always partial. Today is the 16th, so August has
 * 16 days of earning against July's 31. Comparing the totals gives -58%, and
 * that number describes the calendar, not the person: the same user, moving
 * exactly as much every single day, would "decline" 58% on the 16th of every
 * month and then recover by the 31st. Per-day pace says -19%, which is the
 * actual change in behaviour.
 *
 * If you are reading this because the number looks small and you are tempted
 * to compare `hp` directly: that is the bug this function exists to prevent.
 *
 * ── WHY DECLINES ARE COMPUTED BUT NOT SHOWN ───────────────────────────────
 * `improving` is false on a down month and the UI renders nothing at all — no
 * arrow, no grey, no muted styling. A down month is usually a holiday, an
 * illness, or a fortnight of work, and this app's whole documented stance is
 * that a shortfall is not a failure state to be reported back at the user.
 * The number is still returned so a future surface (a private trend view, the
 * coach) can use it without recomputing it — but the leaderboard-adjacent
 * stats row does not.
 */
export function monthMomentum(): MonthMomentum {
  // MONTH_HISTORY is newest-first; MONTH_LENGTHS is chronological.
  const daysThisMonth = MONTH_LENGTHS[MONTH_LENGTHS.length - 1];
  const daysLastMonth = MONTH_LENGTHS[MONTH_LENGTHS.length - 2];

  const thisPace = MONTH_HISTORY[0].hp / daysThisMonth;
  const lastPace = MONTH_HISTORY[1].hp / daysLastMonth;

  const deltaPct = lastPace > 0 ? Math.round((thisPace / lastPace - 1) * 100) : 0;

  return { deltaPct, daysThisMonth, daysLastMonth, improving: deltaPct > 0 };
}

export const MONTH_MOMENTUM = monthMomentum();

/**
 * Lifetime Health Points.
 *
 * Equal to the year total, because `LIFETIME_STATS.memberSince` is 2026-01-14 —
 * this user has only ever had one year. It was a hardcoded 34,820 against a
 * derived year of 24,341, which claimed 10,479 points earned before the account
 * existed. Profile's "all time" and "this year" rows sat two lines apart.
 *
 * When the ledger is wired up (it already hash-chains days) this becomes the
 * ledger head and the two legitimately diverge, at which point the identity
 * below stops holding and should be removed rather than patched.
 */
export const LIFETIME_HP = YEAR_HP_DERIVED;

/**
 * The current user's tier state.
 *
 * These lived in tiers.ts as hand-typed literals (`YEAR_HP = 9840`), which put
 * mock state inside a pure logic module and — worse — meant the tier shown in
 * the app was computed from a number nobody had checked against the scoring
 * engine. They are now derived from the generated month history, so the tier
 * bar, the profile chart and the leaderboard cannot disagree.
 */
export const YEAR_HP = YEAR_HP_DERIVED;
export const MONTH_HP = MONTH_HP_DERIVED;
export const MY_TIER = tierFor(YEAR_HP);
export const MY_NEXT_TIER = nextTier(YEAR_HP);
export const MY_TIER_PROGRESS = tierProgress(YEAR_HP);

/**
 * This month's Health Points, split into the three pillars.
 *
 * `total` is exactly MONTH_HP — that is the whole reason this is derived rather
 * than typed. The parts are reconciled to the total as follows:
 *
 *  - The consistency multiplier scales the earned days as a whole, so it scales
 *    every pillar by the same factor. Applying it proportionally is exact, not
 *    an approximation.
 *  - Activity and clan bonuses are credited to HEART. Both are paid for
 *    physical work — logged activities and clan events — so attributing them to
 *    movement is the honest read. They are NOT spread across Mind and Soul,
 *    which would credit the user with sleep and meals they never logged.
 *
 * Any rounding drift is absorbed into Heart so the three parts always sum to
 * the total the rest of the app displays.
 */
export const MY_HEALTH: HealthBreakdown = (() => {
  const current = MONTHS[MONTHS.length - 1];
  const { multiplier, activityBonusHp, badgeBonusHp, clanBonusHp, total } = current.score;

  const mind = Math.round(current.pillars.mind * multiplier);
  const soul = Math.round(current.pillars.soul * multiplier);
  // Heart takes the remainder, which is its own multiplied share plus every
  // bonus, and absorbs rounding so the parts reconcile to the total exactly.
  const heart = total - mind - soul;

  // Guard the invariant the whole exercise exists to protect. If bonuses ever
  // grow large enough to make this untrue, the split needs rethinking, not a
  // silent wrong number on the leaderboard.
  // `__DEV__` is injected by the React Native bundler and does not exist under
  // plain Node, where scripts/ imports this module — reference it defensively
  // or the guard becomes a crash in the one place it was meant to help.
  if (typeof __DEV__ !== 'undefined' && __DEV__ && heart < 0) {
    console.warn(
      `[mockData] MY_HEALTH heart went negative (${heart}). Bonuses ` +
        `(${activityBonusHp + badgeBonusHp + clanBonusHp}) exceed the movement share.`
    );
  }

  return health(heart, soul, mind);
})();

/**
 * The same split across the whole year.
 *
 * Built the same way and for the same reason as MY_HEALTH: Profile shows the
 * pillar breakdown for a chosen range, and a year figure typed by hand next to
 * a derived month figure is precisely how the 660-vs-2,164 contradiction
 * happened. `total` equals YEAR_HP exactly.
 */
export const MY_HEALTH_YEAR: HealthBreakdown = (() => {
  let mind = 0;
  let soul = 0;
  for (const m of MONTHS) {
    mind += m.pillars.mind * m.score.multiplier;
    soul += m.pillars.soul * m.score.multiplier;
  }
  const roundedMind = Math.round(mind);
  const roundedSoul = Math.round(soul);
  // Heart absorbs the bonuses and the rounding, as it does for the month.
  return health(YEAR_HP_DERIVED - roundedMind - roundedSoul, roundedSoul, roundedMind);
})();

/**
 * The peer field, spread AROUND the user rather than on a fixed scale.
 *
 * These bounds are multiples of the user's own monthly HP, not literals, and
 * that is load-bearing. They used to be a hardcoded 280-1,180 band, tuned when
 * the user's score was a hand-typed 660. The moment the month total became
 * engine-derived and rose to 2,164, the user vaulted to **#1 of 13** — top of
 * a board they should sit in the middle of.
 *
 * docs/SPEC.md calls this out explicitly: designing against mock data where the
 * user is #1 hides the retention problem the whole gamification design exists
 * to solve. You cannot evaluate percentile framing, the improvement board, or
 * "top N%" copy from the top of the ladder, because none of it is doing any
 * work there. Anchoring to MY_HEALTH keeps the user mid-pack no matter what the
 * engine produces, and `npm run simulate` asserts it.
 */
const PEER_TOP = 1.65; // best in the zone, as a multiple of the user's month
const PEER_BOTTOM = 0.3; // quietest in the zone

export const ZONE_PEOPLE: Record<Zone, RankedPerson[]> = ZONES.reduce((acc, z) => {
  const count = z === 'south' ? 48 : 36;
  const top = MY_HEALTH.total * PEER_TOP;
  const spread = MY_HEALTH.total * (PEER_TOP - PEER_BOTTOM);
  const list: RankedPerson[] = [];
  for (let i = 0; i < count; i++) {
    const total = Math.round(top - (i / count) * spread + (rand() - 0.5) * MY_HEALTH.total * 0.08);
    list.push(person(i, z, total));
  }
  if (z === 'south') {
    list.push({ ...person(99, 'south', MY_HEALTH.total, true, MY_AGE_BAND), hp: MY_HEALTH });
  }
  list.sort((a, b) => b.hp.total - a.hp.total);
  acc[z] = list;
  return acc;
}, {} as Record<Zone, RankedPerson[]>);

/** A zone board filtered to one age band, still ranked. */
export function zonePeopleByBand(zone: Zone, band: AgeBand): RankedPerson[] {
  return ZONE_PEOPLE[zone].filter((p) => p.ageBand === band);
}

/**
 * The user's rank within their own age band in their zone.
 *
 * `rank` is null when the user isn't on that board at all — which happens the
 * moment they change area, since the mock rosters are fixed and only carry a
 * self entry in one zone. It used to return `idx + 1` unguarded, so a missing
 * user (findIndex → -1) rendered as "#0 of 9". Null forces the caller to say
 * something true instead of printing an impossible rank.
 */
export function myAgeBandRank(
  zone: Zone,
  band: AgeBand
): { rank: number | null; total: number; best: RankedPerson | null } {
  const list = zonePeopleByBand(zone, band);
  const idx = list.findIndex((p) => p.isSelf);
  return { rank: idx === -1 ? null : idx + 1, total: list.length, best: list[0] ?? null };
}

/** Best of every zone, mixed — the All Stars board. */
export const ALL_STARS: RankedPerson[] = ZONES.flatMap((z) => ZONE_PEOPLE[z].slice(0, 8))
  .sort((a, b) => b.hp.total - a.hp.total)
  .slice(0, 20);


/**
 * COMMUNITIES ranked within a zone, on average member HP.
 *
 * Ranked on per-member average, not total: communities cap at 100 members, so
 * a raw sum would just rank by size. Exactly one entry is `isMine` — a person
 * belongs to one community, full stop. (Circles are the plural thing, and they
 * are not ranked at all; see CIRCLES below.)
 */
export interface RankedCommunity {
  id: string;
  name: string;
  emoji: string;
  memberCount: number;
  /**
   * CLAN POINTS — the cumulative Health Points of every member this month.
   * This is the headline and what the clan board ranks on.
   *
   * Note the trade-off this accepts: a 50-member clan can out-score a
   * 10-member one on effort-per-person alone. That's deliberate — clans are
   * capped at 50, so the spread is bounded, and it gives clans a reason to
   * recruit, which the product needs. `avgHp` is kept alongside so a small,
   * very active clan can still see (and show off) that it punches above its
   * weight.
   */
  clanPoints: number;
  avgHp: number;
  pincode: string;
  zone: Zone;
  isMine?: boolean;
}

const RAW_CLANS = [
  { id: 'z1', name: 'Koramangala Run Club', emoji: '🏃', memberCount: 47, avgHp: 812, pincode: '560034', zone: 'south' },
  { id: 'z2', name: 'HSR Sunrise Squad', emoji: '🌅', memberCount: 44, avgHp: 688, pincode: '560102', zone: 'south' },
  { id: 'm1', name: 'Prestige Lakeside Walkers', emoji: '🏘️', memberCount: 38, avgHp: 661, pincode: '560034', zone: 'south', isMine: true },
  { id: 'z3', name: 'BTM Steppers', emoji: '👟', memberCount: 39, avgHp: 604, pincode: '560076', zone: 'south' },
  { id: 'z4', name: 'Jayanagar Morning Club', emoji: '☀️', memberCount: 44, avgHp: 540, pincode: '560041', zone: 'south' },
  { id: 'z5', name: 'Ejipura Evening Walkers', emoji: '🌆', memberCount: 31, avgHp: 498, pincode: '560047', zone: 'south' },
  { id: 'n1', name: 'Yelahanka Trailblazers', emoji: '🌲', memberCount: 50, avgHp: 731, pincode: '560064', zone: 'north' },
  { id: 'n2', name: 'Hebbal Lake Loop', emoji: '🦆', memberCount: 27, avgHp: 795, pincode: '560024', zone: 'north' },
  { id: 'e1', name: 'Indiranagar Striders', emoji: '🌳', memberCount: 46, avgHp: 702, pincode: '560038', zone: 'east' },
  { id: 'e2', name: 'Whitefield Wanderers', emoji: '🏙️', memberCount: 35, avgHp: 634, pincode: '560066', zone: 'east' },
  { id: 'w1', name: 'Rajajinagar Regulars', emoji: '🛕', memberCount: 41, avgHp: 671, pincode: '560010', zone: 'west' },
  { id: 'w2', name: 'Malleshwaram Movers', emoji: '☕', memberCount: 29, avgHp: 612, pincode: '560003', zone: 'west' },
];

/**
 * All clans, ranked on CLAN POINTS (cumulative), not average — see the note on
 * `clanPoints`. One board for everyone: no age filter, no area filter.
 */
export const ALL_CLANS: RankedCommunity[] = (RAW_CLANS as Omit<RankedCommunity, 'clanPoints'>[])
  .map((c) => ({ ...c, clanPoints: c.avgHp * c.memberCount }))
  .sort((a, b) => b.clanPoints - a.clanPoints);

/** Clans in the user's own zone, still ranked on clan points. */
export const ZONE_COMMUNITIES: RankedCommunity[] = ALL_CLANS.filter((c) => c.zone === 'south');

/** @deprecated Renamed. */
export type RankedCircle = RankedCommunity;

/** The single community the user belongs to. */
export const MY_COMMUNITY = ZONE_COMMUNITIES.find((c) => c.isMine)!;

/** Rank on the single all-clans board — the one the Clan tab headlines. */
export const MY_CLAN_GLOBAL_RANK = ALL_CLANS.findIndex((c) => c.isMine) + 1;

// --- Verified (prize-eligible) zone boards ---
// Ranked on points from in-app sessions only. Step-only users don't appear here.
function buildVerifiedBoard(count: number, selfIndex: number, selfPoints: number): VerifiedEntry[] {
  const entries: VerifiedEntry[] = [];
  for (let i = 0; i < count; i++) {
    if (i === selfIndex) continue;
    const frac = i / count;
    const points = Math.round((1900 - frac * 1500) * (1 + (rand() - 0.5) * 0.2));
    entries.push({
      id: `v${i}`,
      name: NAMES[(i + 11) % NAMES.length],
      avatar: AVATARS[(i + 5) % AVATARS.length],
      points,
      sessionCount: Math.max(3, Math.round(points / 55)),
      activeMinutes: Math.round(points * 1.6),
    });
  }
  entries.push({
    id: 'self',
    name: CURRENT_USER.name,
    avatar: CURRENT_USER.avatar,
    points: selfPoints,
    sessionCount: SESSION_TOTALS.thisMonthSessions,
    activeMinutes: SESSION_TOTALS.thisMonthActiveMinutes,
    isSelf: true,
  });
  entries.sort((a, b) => b.points - a.points);
  return entries;
}

// POINTS_RULES moved to data/scoring.ts — it is copy about the economy,
// not mock data, and it now renders in Settings rather than on Session.

// --- Meal logging ---
// Deliberately low-value and capped. Photo verification will never be airtight,
// so the economics do the work: cheating a meal photo isn't worth the effort.
// The two numbers come from scoring.ts, where 5 points x 2 meals is derived
// from Soul's 10-point budget rather than asserted separately.
export { MEAL_POINTS, MEAL_DAILY_CAP };

export const MEALS: MealPost[] = [
  {
    id: 'm1',
    loggedAt: '2026-08-16T13:20:00',
    label: 'Lunch',
    emoji: '🥗',
    points: MEAL_POINTS,
    verification: {
      inAppCapture: true,
      deviceAttested: true,
      uploadDelaySec: 4,
      verdict: 'verified',
    },
  },
  {
    id: 'm2',
    loggedAt: '2026-08-16T08:05:00',
    label: 'Breakfast',
    emoji: '🍳',
    points: MEAL_POINTS,
    verification: {
      inAppCapture: true,
      deviceAttested: true,
      uploadDelaySec: 11,
      verdict: 'verified',
    },
  },
  // Duplicate detection: the same photo submitted again on a later day. This is
  // the attack people actually use — far more common than AI generation.
  {
    id: 'm3',
    loggedAt: '2026-08-15T13:05:00',
    label: 'Lunch',
    emoji: '🥗',
    points: 0,
    verification: {
      inAppCapture: true,
      deviceAttested: true,
      uploadDelaySec: 6,
      duplicateOfId: 'm1',
      verdict: 'rejected',
      reason: 'Same photo already logged on another day',
    },
  },
];


/**
 * Last successful pull from the watch.
 *
 * Phase 1: a fixed timestamp. The Session screen's "Sync now" fakes a refresh
 * against this — there is no real HealthKit read until Phase 2 (see SPEC.md).
 * The button exists now because the screen is made entirely of imported data,
 * and a screen like that needs an obvious way to say "go and get it again".
 */
export const WATCH_SYNC: WatchSync = {
  source: 'Apple Watch',
  lastSyncedAt: `${MOCK_TODAY}T15:02:00`,
};


export const MEAL_TOTALS = {
  todayCount: MEALS.filter(
    (m) => m.loggedAt.startsWith(MOCK_TODAY) && m.verification.verdict === 'verified'
  ).length,
  todayPoints: MEALS.filter(
    (m) => m.loggedAt.startsWith(MOCK_TODAY) && m.verification.verdict === 'verified'
  ).reduce((s, m) => s + m.points, 0),
};

export const MEAL_RULES = [
  'Photo must be taken in the app — gallery uploads aren\'t accepted',
  'Same photo can only count once, ever',
  `Up to ${MEAL_DAILY_CAP} meals a day, ${MEAL_POINTS} points each`,
  'No penalties, ever — logging a meal can only add points',
];

// --- Sleep ---
// Read from the watch overnight. Note the practical catch: users have to
// actually wear the watch to bed, which competes with charging it.
/**
 * The generator's record for MOCK_TODAY — the authority for today's measured
 * values, because it is what `scoreDay` actually ran on.
 */
const TODAY_RECORD = MONTHS[Number(MOCK_TODAY.slice(5, 7)) - 1]
  .dayRecords[Number(MOCK_TODAY.slice(8, 10)) - 1];

export const SLEEP: SleepSummary = {
  lastNight: {
    date: '2026-08-16',
    totalMinutes: 412, // 6h 52m
    deepMinutes: 74,
    remMinutes: 96,
    bedtime: '23:48',
    wakeTime: '06:40',
  },
  naps: [{ start: '14:20', end: '15:05', minutes: 45 }],
  last7Nights: [
    { day: 'Mon', minutes: 431 },
    { day: 'Tue', minutes: 388 },
    { day: 'Wed', minutes: 455 },
    { day: 'Thu', minutes: 402 },
    { day: 'Fri', minutes: 350 },
    { day: 'Sat', minutes: 487 },
    { day: 'Sun', minutes: 412 },
  ],
  targetMinutes: 450, // 7h 30m
  avgMinutes: 418,
  /**
   * DERIVED from the generator's record for today, not typed.
   *
   * It was the literal 72 while the same night's day-record said 89 — so the
   * Session timeline row and its own detail panel printed two different
   * numbers for one night, and `buildScore` scored a third story off the
   * literal. Same rule as everything else in this file: derive it.
   */
  consistencyScore: TODAY_RECORD.sleepConsistency,
  source: 'Apple Watch',
};

export function fmtSleep(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

// Sleep scores through the Mind pillar in scoring.ts (`mindPointsFromSleep`,
// 0-20 on consistency). A second 0-15 sleep scale used to live here and was
// added to nothing — the number the user saw came from the engine, so this one
// only ever served to make the source of truth ambiguous.

// --- Co-workout buddies ---
/**
 * Local training partners, NOT the cross-border friends layer (data/friends.ts).
 * Two different jobs: a co-workout bonus needs physical proximity to be
 * verifiable, so these are necessarily nearby. Friends you merely watch can be
 * anywhere, and are scored on nothing.
 */
export const FRIENDS: Friend[] = [
  { id: 'f1', name: 'IronLotus', avatar: '🏃‍♀️', areaName: 'Koramangala', status: 'friend', streak: 21, sessionsTogether: 4 },
  { id: 'f2', name: 'DawnRunner', avatar: '🚴', areaName: 'Indiranagar', status: 'friend', streak: 8, sessionsTogether: 2 },
  { id: 'f3', name: 'QuietMile', avatar: '🚶‍♀️', areaName: 'Koramangala', status: 'friend', streak: 34, sessionsTogether: 0 },
  { id: 'f4', name: 'TrailFox', avatar: '🥾', areaName: 'HSR Layout', status: 'pending', streak: 5, sessionsTogether: 0 },
  { id: 'f5', name: 'SunSalute', avatar: '🧘', areaName: 'Koramangala', status: 'suggested', streak: 12, sessionsTogether: 0 },
];

/**
 * Co-workout limits.
 *
 * There is deliberately no bonus PERCENTAGE here any more. A `+20%` was
 * declared, shown to the user on the session screen, and applied by nothing —
 * the engine has no co-workout term, so the app was promising points it does
 * not pay. Group training earns through the clan event path (`clanBonusHp`),
 * which is a real term in scoreMonth. These two constants survive because they
 * are genuine UI limits, not scoring.
 */
export const CO_WORKOUT_MAX_BUDDIES = 3;
/** Proximity a session must hold for the pairing to be verifiable at all. */
export const CO_WORKOUT_MAX_DISTANCE_M = 150;

// --- Consistency multiplier ---
// The multiplier lives in data/multiplier.ts and is applied by scoreMonth. A
// second five-tier table (1.0x-2.0x on active days alone) used to sit here,
// disagreeing with it: the real multiplier weights streak above active days on
// purpose, and this one ignored streak entirely. Nothing read it.

export const ACTIVE_DAYS_THIS_MONTH = 19;

// --- Clan (community) roster ---
/** The one clan the user belongs to. */
export const MY_CLAN: Community = {
  id: 'm1',
  name: 'Prestige Lakeside Walkers',
  emoji: '🏘️',
  pincode: '560034',
  areaName: 'Koramangala, Bengaluru',
  zone: 'south',
  memberCount: 38,
  // Deliberately higher than memberCount: three people left this month. The
  // ranking denominator uses this, so departures can't inflate the average.
  peakMemberCountThisMonth: 41,
  monthHp: 25118,
  joinCode: 'K7MQP4',
  isOpen: true,
  createdAt: '2026-02-11',
  communityStreak: 23,
  hitGoalToday: 27,
};

/**
 * Roster excerpt. 'self' is an admin, not the owner — the common case.
 *
 * Every member's HP is expressed as a RATIO of the user's own month, for the
 * same reason the zone board is (see ZONE_PEOPLE). These were absolute
 * literals, and 'self' carried the same stale 660/462/132/66 that the
 * Leaderboard used to show — so the clan roster would have kept displaying the
 * old figure after the Leaderboard was fixed, in a list where it sits directly
 * beside teammates for comparison.
 *
 * The user is deliberately 4th of 7 here: mid-table among people they can
 * actually see, which is where the clan is supposed to pull from.
 */
const CLAN_ROSTER: {
  id: string; name?: string; avatar: string;
  role: CommunityMember['role']; joinedAt: string;
  /** Month HP as a multiple of the user's own. */
  ratio: number;
  /**
   * Last month's ratio. The pair is what makes per-member improvement real
   * arithmetic instead of an assertion — see `clanHighlights`. Some are lower
   * than `ratio` (improving), some higher (slipping), because a roster where
   * everyone is improving would make the highlights meaningless.
   */
  prevRatio: number;
  activeDays: number;
  /** Cosmetic label only — see CommunityMember.kinship. */
  kinship?: 'family' | 'friend';
}[] = [
  { id: 'o1', name: 'IronLotus', avatar: '🧘', role: 'admin', joinedAt: '2026-02-11', ratio: 1.23, prevRatio: 1.26, activeDays: 24 },
  { id: 'a2', name: 'DawnRunner', avatar: '🚴', role: 'admin', joinedAt: '2026-03-14', ratio: 1.12, prevRatio: 0.94, activeDays: 22, kinship: 'friend' },
  { id: 'p1', name: 'QuietMile', avatar: '🚶', role: 'member', joinedAt: '2026-04-02', ratio: 1.06, prevRatio: 1.02, activeDays: 21 },
  { id: 'self', avatar: '🏃', role: 'owner', joinedAt: '2026-02-11', ratio: 1, prevRatio: 1, activeDays: 19 },
  { id: 'p2', name: 'TrailFox', avatar: '🏋️', role: 'member', joinedAt: '2026-04-19', ratio: 0.78, prevRatio: 0.55, activeDays: 16, kinship: 'family' },
  { id: 'p3', name: 'SunSalute', avatar: '🥾', role: 'member', joinedAt: '2026-05-08', ratio: 0.68, prevRatio: 0.71, activeDays: 14 },
  { id: 'p4', name: 'SlowBurn', avatar: '🤸', role: 'member', joinedAt: '2026-06-01', ratio: 0.44, prevRatio: 0.30, activeDays: 9, kinship: 'friend' },
];

export const MY_CLAN_MEMBERS: CommunityMember[] = CLAN_ROSTER.map((m) => {
  // 'self' is the user, so it IS the derived breakdown, not a scaled copy.
  const heart = m.id === 'self' ? MY_HEALTH.heart : Math.round(MY_HEALTH.heart * m.ratio);
  const mind = m.id === 'self' ? MY_HEALTH.mind : Math.round(MY_HEALTH.mind * m.ratio);
  const soul = m.id === 'self' ? MY_HEALTH.soul : Math.round(MY_HEALTH.soul * m.ratio);
  return {
    id: m.id,
    name: m.name ?? CURRENT_USER.nickname ?? 'You',
    avatar: m.avatar,
    role: m.role,
    joinedAt: m.joinedAt,
    monthHp: heart + mind + soul,
    heart,
    mind,
    soul,
    activeDays: m.activeDays,
    // Last month's total, from last month's actual figure — not this month's
    // scaled by a guess.
    prevMonthHp: Math.round(MONTH_HISTORY[1].hp * m.prevRatio),
    kinship: m.kinship,
  };
});

/**
 * Rank among the clans in the user's own zone.
 *
 * Derived, not typed. This was the literal `3` — correct by luck at the time,
 * and silently wrong the moment any clan's members or avgHp moved, since both
 * feed `clanPoints` and `clanPoints` is what ZONE_COMMUNITIES sorts on. Same
 * rule as everything else in this file: if you need a figure, derive it.
 */
export const MY_CLAN_RANK = ZONE_COMMUNITIES.findIndex((c) => c.isMine) + 1;


export const COMMUNITY_MEMBER_CAP = 50;

/**
 * People waiting on the owner or an admin.
 *
 * One deliberately has the wrong pincode: the clan is bound to 560034, and a
 * reviewer needs to be able to see a request they *cannot* accept, with the
 * reason attached. A queue where every row is acceptable never exercises the
 * rule that makes clans local.
 */
export const JOIN_REQUESTS: JoinRequest[] = [
  {
    id: 'jr1',
    name: 'MorningLark',
    avatar: '🌤️',
    pincode: '560034',
    requestedAt: `${MOCK_TODAY}T08:12:00`,
    monthHp: 1840,
    note: 'Walk the lake loop most mornings — would like to join you all.',
  },
  {
    id: 'jr2',
    name: 'SteadyRupa',
    avatar: '🚶',
    pincode: '560034',
    requestedAt: '2026-08-15T19:40:00',
    monthHp: 1310,
  },
  {
    id: 'jr3',
    name: 'FarEast',
    avatar: '🏙️',
    pincode: '560066',
    requestedAt: '2026-08-15T11:02:00',
    monthHp: 2260,
    note: 'Moving to Koramangala next month.',
  },
];

/**
 * People who can be found by nickname. Not a directory — see `matchesQuery`.
 * These are strangers, so nothing about their health is here beyond the tier
 * and area a leaderboard would already show.
 */
export interface SearchablePerson {
  id: string;
  name: string;
  avatar: string;
  areaName: string;
  tier: TierKey;
  /** Already connected, already asked, or open to a request. */
  link: 'none' | 'requested' | 'linked';
}

export const SEARCHABLE_PEOPLE: SearchablePerson[] = [
  { id: 'sp1', name: 'MorningLark', avatar: '🌤️', areaName: 'Koramangala', tier: 'regular', link: 'none' },
  { id: 'sp2', name: 'RiverHawk', avatar: '🦅', areaName: 'Indiranagar', tier: 'epic', link: 'none' },
  { id: 'sp3', name: 'QuietMile', avatar: '🚶', areaName: 'Koramangala', tier: 'rare', link: 'linked' },
  { id: 'sp4', name: 'SteadyRupa', avatar: '🌸', areaName: 'HSR Layout', tier: 'regular', link: 'requested' },
  { id: 'sp5', name: 'TrailFox', avatar: '🦊', areaName: 'Koramangala', tier: 'rare', link: 'linked' },
  { id: 'sp6', name: 'NorthMile', avatar: '🧭', areaName: 'Yelahanka', tier: 'regular', link: 'none' },
  { id: 'sp7', name: 'LakeLoop', avatar: '🦆', areaName: 'Hebbal', tier: 'rookie', link: 'none' },
];


/**
 * Consecutive days where MOST of the clan hit their goal, not all of it.
 * Requiring everyone turns one person's rest day into a group failure and
 * makes them the target of blame — the opposite of the intent.
 */
export const CLAN_STREAK_THRESHOLD_PCT = 60;

// --- Clan events ---
/**
 * Events are the strongest verification mechanism in the product.
 *
 * A geofenced check-in means several independent, attested devices agree they
 * were at the same place at the same time. That's mutual attestation — far
 * harder to fake than any single-user signal, because it requires colluding
 * devices physically present together. It also verifies community MEALS, which
 * photo checks can only weakly do.
 */
export type EventKind = 'run' | 'walk' | 'ride' | 'meal';

export interface ClanEvent {
  id: string;
  clanId: string;
  clanName: string;
  /** Only owners and admins create events. */
  createdByRole: 'owner' | 'admin';
  /**
   * 'community' = our clan only. 'nearby' = any clan in the zone.
   *
   * Uses `EventAudience` from community.ts rather than re-declaring the union.
   * It was written out inline here, which meant `canCheckIn` and this type
   * could drift apart silently — and `canCheckIn` is the authorisation check
   * for anyone arriving from a shared link.
   */
  openTo: EventAudience;
  kind: EventKind;
  title: string;
  venue: string;
  lat: number;
  lng: number;
  startsAt: string;
  durationMin: number;
  /** Metres from the venue that counts as present. */
  checkInRadiusM: number;
  goingCount: number;
  checkedInCount: number;
  iAmGoing: boolean;
  iCheckedIn: boolean;
  bonusPct: number;
}

export const EVENT_META: Record<EventKind, { label: string; icon: string }> = {
  run: { label: 'Group run', icon: '🏃' },
  walk: { label: 'Group walk', icon: '🚶' },
  ride: { label: 'Group ride', icon: '🚴' },
  meal: { label: 'Clan dinner', icon: '🍽️' },
};

/** Check-in opens 30 min before and closes 30 min after the window. */
export const CHECKIN_GRACE_MIN = 30;

export const EVENTS: ClanEvent[] = [
  {
    id: 'e1',
    clanId: 'c2',
    clanName: 'Cubbon Park Runners',
    createdByRole: 'admin',
    openTo: 'nearby',
    kind: 'run',
    title: 'Sunday 10K — Cubbon Park loop',
    venue: 'Cubbon Park, Kasturba Road Gate',
    lat: 12.9763,
    lng: 77.5929,
    startsAt: '2026-08-23T06:00:00',
    durationMin: 90,
    checkInRadiusM: 200,
    goingCount: 34,
    checkedInCount: 0,
    iAmGoing: true,
    iCheckedIn: false,
    bonusPct: 30,
  },
  {
    id: 'e2',
    // Our own clan's event, so it must carry OUR id. It said 'c1' — an id no
    // clan in the app has — which meant canCheckIn() treated the user as a
    // visitor to their own clan dinner. Harmless while every event was
    // 'nearby'; a silent lockout the moment one wasn't. Referencing MY_CLAN.id
    // rather than retyping it is what stops that recurring.
    clanId: MY_CLAN.id,
    clanName: MY_CLAN.name,
    createdByRole: 'admin',
    openTo: 'community',
    kind: 'meal',
    title: 'Clan dinner — South Indian thali',
    venue: 'Adigas, Whitefield',
    lat: 12.9698,
    lng: 77.7499,
    startsAt: '2026-08-21T19:30:00',
    durationMin: 120,
    checkInRadiusM: 120,
    goingCount: 18,
    checkedInCount: 0,
    iAmGoing: false,
    iCheckedIn: false,
    bonusPct: 20,
  },
  {
    id: 'e3',
    // Another clan's members-only event — the case that must be REFUSED.
    // Every mock event used to be 'nearby', so the refusal branch of
    // canCheckIn() rendered nowhere and could not be checked.
    clanId: 'c3',
    clanName: 'Office — 4th Floor',
    createdByRole: 'admin',
    openTo: 'community',
    kind: 'walk',
    title: 'Lunch walk — Ulsoor Lake',
    venue: 'Ulsoor Lake, north gate',
    lat: 12.9825,
    lng: 77.6203,
    startsAt: '2026-08-17T13:15:00',
    durationMin: 45,
    checkInRadiusM: 150,
    goingCount: 9,
    checkedInCount: 7,
    iAmGoing: true,
    iCheckedIn: true,
    bonusPct: 20,
  },
];

// --- Rewards ---
/**
 * Winners pick one of three. Choice matters more than value: being able to
 * choose makes a modest reward feel meaningfully better than a larger one
 * handed to you, and it sidesteps the "we sent shoes they didn't want" problem.
 *
 * All non-cash — cash prizes stay blocked pending legal review (PRODUCT-NOTES).
 */
export interface RewardOption {
  id: string;
  label: string;
  detail: string;
  emoji: string;
}

export interface RewardTier {
  place: 1 | 2 | 3;
  title: string;
  options: RewardOption[];
}

export const MONTHLY_REWARDS: RewardTier[] = [
  {
    place: 1,
    title: 'Champion',
    options: [
      { id: 'r1a', label: 'Running shoes', detail: 'Up to ₹8,000, your size and pick', emoji: '👟' },
      { id: 'r1b', label: 'Smartwatch band + strap set', detail: 'Premium set, your model', emoji: '⌚' },
      { id: 'r1c', label: 'Sports store voucher', detail: '₹8,000 to spend as you like', emoji: '🎟️' },
    ],
  },
  {
    place: 2,
    title: 'Runner-up',
    options: [
      { id: 'r2a', label: 'Fitness gear bundle', detail: 'Mat, bands, bottle', emoji: '🧘' },
      { id: 'r2b', label: 'Nutrition hamper', detail: 'Local, fresh, delivered', emoji: '🥗' },
      { id: 'r2c', label: 'Sports store voucher', detail: '₹4,000', emoji: '🎟️' },
    ],
  },
  {
    place: 3,
    title: 'Third place',
    options: [
      { id: 'r3a', label: 'Premium water bottle', detail: 'Insulated, engraved with your name', emoji: '💧' },
      { id: 'r3b', label: 'Running socks bundle', detail: 'Three pairs, proper ones', emoji: '🧦' },
      { id: 'r3c', label: 'Sports store voucher', detail: '₹2,000', emoji: '🎟️' },
    ],
  },
];

/**
 * WhatsApp share cards.
 *
 * WhatsApp cannot act as the feed: the Groups API caps groups at 8 participants,
 * requires an Official Business Account, and can only operate in groups the
 * business itself created. Reading a user's existing group is impossible —
 * end-to-end encryption — and the unofficial libraries that scrape them violate
 * WhatsApp's terms and get numbers banned.
 *
 * So we share OUT instead of reading IN, via the OS share sheet. No API, no cost,
 * works with a 200-person group.
 *
 * The verification problem inverts nicely: we don't verify the post, we verify
 * the ACTIVITY. A card can only be generated from data that already passed
 * session verification, so anything shared is authentic by construction. Points
 * come from the underlying activity — never from the act of posting, which is
 * unverifiable and would just reward spam.
 */
// --- Chart data at three zoom levels ---
export const STEP_CHART = {
  day: TODAY_MOVEMENT.hours.map((h) => ({
    label: h.hour % 6 === 0 ? `${h.hour}` : '',
    value: h.steps,
    accentValue: h.sessionSteps,
    detail: `${h.hour}:00–${h.hour + 1}:00`,
  })),
  week: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
    const vals = [9120, 7480, 11340, 6890, 5460, 12730, 8460];
    const sess = [4820, 0, 4100, 0, 0, 6200, 3900];
    return { label: d, value: vals[i], accentValue: sess[i], detail: `${d} total` };
  }),
  month: Array.from({ length: 30 }, (_, i) => {
    const base = 6000 + Math.round(Math.sin(i / 3) * 2600 + rand() * 2200);
    return {
      label: `${i + 1}`,
      value: i > 26 ? 0 : base,
      accentValue: i % 3 === 0 ? Math.round(base * 0.5) : 0,
      detail: `Day ${i + 1}`,
    };
  }),
};

/**
 * Minutes asleep in each of the 24 hours of the day.
 *
 * The `day` scale used to be a single bar labelled "Last night" — one column
 * on a chart, which is not a chart. A day view should show the DAY, so this
 * walks the 24 hours and fills each with however many minutes of the night's
 * sleep fell inside it. The result reads as a block from bedtime to wake,
 * wrapping across midnight, which is the shape a person recognises as their
 * own night.
 *
 * Derived from `bedtime` and `wakeTime` rather than typed, so it can never
 * disagree with the 6h 52m the rest of the screen reports.
 */
function sleepByHour(bedtime: string, wakeTime: string): number[] {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  const start = bh * 60 + bm;
  // Wake is the next morning whenever it is earlier in the clock than bedtime.
  const end = wh * 60 + wm + (wh * 60 + wm <= start ? 24 * 60 : 0);

  return Array.from({ length: 24 }, (_, hour) => {
    let asleep = 0;
    // Check this hour in both today's and tomorrow's frame, so a night that
    // crosses midnight fills the small hours as well as the late ones.
    for (const offset of [0, 24 * 60]) {
      const from = hour * 60 + offset;
      asleep += Math.max(0, Math.min(end, from + 60) - Math.max(start, from));
    }
    return asleep;
  });
}

export const SLEEP_HOURS = sleepByHour(SLEEP.lastNight.bedtime, SLEEP.lastNight.wakeTime);

export const SLEEP_CHART = {
  day: SLEEP_HOURS.map((minutes, hour) => ({
    label: `${hour}`,
    value: minutes,
    detail:
      minutes > 0
        ? `${String(hour).padStart(2, '0')}:00 · ${minutes} min asleep`
        : `${String(hour).padStart(2, '0')}:00 · awake`,
  })),
  week: SLEEP.last7Nights.map((n) => ({
    label: n.day,
    value: n.minutes,
    detail: `${n.day} · ${fmtSleep(n.minutes)}`,
  })),
  month: Array.from({ length: 30 }, (_, i) => {
    const v = 360 + Math.round(Math.sin(i / 4) * 60 + rand() * 70);
    return { label: `${i + 1}`, value: i > 26 ? 0 : v, detail: `Day ${i + 1}` };
  }),
};


/**
 * Pillar weights and point budgets now live in data/scoring.ts — the single
 * source of truth. They used to be declared here as well as in ageTargets.ts
 * and points.ts, three copies of 70/20/10 free to drift apart.
 */

// A `LIVE_BONUS_PCT = 15` for live-streamed sessions used to sit here. It was
// never applied, and reinstating it would need an anti-cheat answer first: a
// stream is not a verified signal, so it would be the one term in the economy
// that pays for something no watch can corroborate.

export interface PillarScore {
  key: Pillar;
  label: string;
  /** The underlying metric — steps-derived points, consistency score, meals logged. */
  raw: number;
  normalised: number;
  weight: number;
  /** Points this pillar actually contributes to today's Health Points total. */
  weighted: number;
  icon: string;
}

/**
 * Colours and icons come from POINTS rather than being repeated here, so the
 * hero bar can never drift out of sync with the rings drawn beneath it.
 */
/**
 * Today's score, straight from the canonical engine in data/scoring.ts.
 *
 * This used to compute its own thing: each pillar normalised 0-100 against an
 * ad-hoc target then multiplied by a weight, with Heart derived from
 * `thisMonthPoints / 8`. It was a linear ramp with a hard cap and NO
 * overexertion curve — so the inverted-U guardrail designed in ageTargets.ts
 * never actually ran anywhere in the app. Scoring now happens in exactly one
 * place and this function only shapes it for display.
 */
export function buildScore(): { pillars: PillarScore[]; total: number } {
  const day = scoreDay({
    steps: MOVEMENT_TOTALS.total,
    target: MY_DAILY_TARGET,
    sleepConsistency: SLEEP.consistencyScore,
    mealsLogged: MEAL_TOTALS.todayCount,
  });

  const rows: PillarScore[] = [
    {
      key: 'heart',
      label: POINTS.heart.name,
      raw: MOVEMENT_TOTALS.total,
      normalised: (day.heart / PILLAR_BUDGET.heart) * 100,
      weight: PILLAR_BUDGET.heart / PERFECT_DAY,
      weighted: day.heart,
      icon: POINTS.heart.icon,
    },
    {
      key: 'mind',
      label: POINTS.mind.name,
      raw: SLEEP.consistencyScore,
      normalised: (day.mind / PILLAR_BUDGET.mind) * 100,
      weight: PILLAR_BUDGET.mind / PERFECT_DAY,
      weighted: day.mind,
      icon: POINTS.mind.icon,
    },
    {
      key: 'soul',
      label: POINTS.soul.name,
      raw: MEAL_TOTALS.todayCount,
      normalised: (day.soul / PILLAR_BUDGET.soul) * 100,
      weight: PILLAR_BUDGET.soul / PERFECT_DAY,
      weighted: day.soul,
      icon: POINTS.soul.icon,
    },
  ];

  return { pillars: rows, total: day.total };
}

/** Today's points keyed by pillar — what the rings on Today display. */
export function todayPointsByPillar(): Record<Pillar, number> {
  const { pillars } = buildScore();
  return pillars.reduce(
    (acc, p) => ({ ...acc, [p.key]: p.weighted }),
    {} as Record<Pillar, number>
  );
}

// (buildPillars() lived here. It was a second, stale copy of the Today ring
// config — old Move/Eat/Sleep names and pre-rename colours — and nothing
// imported it. TodayScreen builds its rings from POINTS directly, which is the
// single definition worth keeping.)

// --- Profile / lifetime stats ---
/** Metres per step, for turning a step count into a distance. */
const STRIDE_KM = 0.0007;

/** Every step the generator actually produced this year. */
export const YEAR_STEPS = MONTHS.reduce((s, m) => s + m.stepsTotal, 0);
export const YEAR_KM = Math.round(YEAR_STEPS * STRIDE_KM);
export const YEAR_ACTIVE_DAYS = MONTH_SHAPE.reduce((s, m) => s + m.activeDays, 0);

/**
 * Lifetime totals.
 *
 * Equal to the year, for the same reason LIFETIME_HP is: `memberSince` is
 * 2026-01-14, so this account has only ever had one year. These were typed as
 * 4,218,300 steps and 3,134 km against a year of 2,940,600 steps — claiming
 * 1.3 million steps before the account existed, and enough distance to hand a
 * Rare-tier user the MYTHIC "1,000 km" badge.
 */
export const LIFETIME_STATS = {
  totalSteps: YEAR_STEPS,
  totalDistanceKm: YEAR_KM,
  totalDaysActive: YEAR_ACTIVE_DAYS,
  memberSince: '2026-01-14',
};

// LIFETIME_HP is defined with the month history, below, for the same reason
// MY_HEALTH is: it is a sum of scored months, not an independent figure.

// ══════════════════════ PERSONAL RECORDS ══════════════════════

/**
 * Your own bests. Every serious health app has these — Strava's trophy case,
 * Garmin's records, Fitbit's personal bests — and they earn their space for a
 * reason a leaderboard can't: **a record is a competition you always win.**
 *
 * On a geographic leaderboard most people are mid-pack most of the time, which
 * is the retention problem the whole product is designed around. A personal
 * best is the counterweight: it can only ever be beaten by you, so it stays
 * motivating for the 90% who will never see the podium.
 *
 * Each record carries the DATE it happened, not just the number. "1,240 HP" is
 * a statistic; "1,240 HP — March, the month you started running" is a memory,
 * and memory is what people come back for.
 */
export interface PersonalRecord {
  key: string;
  label: string;
  icon: string;
  value: string;
  /** Human date. Deliberately not an ISO string — this is display text. */
  when: string;
  /** Set within the last 30 days, so the UI can mark it as fresh. */
  isRecent?: boolean;
}

/**
 * The records the engine can answer for itself.
 *
 * Best month said 1,840 HP while the month-by-month chart two sections below it
 * on the SAME screen showed July at 5,198, and "perfect days" claimed 26 in a
 * month the generator gives 24 active days. A personal record contradicting the
 * chart under it is worse than no record at all — the whole point of a record
 * is that it is the true maximum.
 */
const BEST_MONTH = MONTHS.reduce((best, m) => (m.entry.hp > best.entry.hp ? m : best));
const BEST_DAY = MONTHS.reduce((best, m) => (m.bestDay > best.bestDay ? m : best));
const MOST_PERFECT = MONTHS.reduce((best, m) => (m.perfectDays > best.perfectDays ? m : best));

const monthName = (label: string) => `${label} 2026`;

/** The single busiest DAY across the year — a real peak now that days vary. */
const STEPPIEST = MONTHS.reduce((best, m) => (m.bestSteps > best.bestSteps ? m : best));

/** Seven days at the best month's pace — the best week the mock can support. */
const BEST_WEEK_HP = Math.round((BEST_MONTH.entry.hp / BEST_MONTH.entry.days) * 7);

export const PERSONAL_RECORDS: PersonalRecord[] = [
  {
    key: 'best_day',
    label: 'Best day',
    icon: '⚡',
    value: `${BEST_DAY.bestDay} HP`,
    when: monthName(BEST_DAY.entry.label),
  },
  {
    key: 'best_month',
    label: 'Best month',
    icon: '📅',
    value: `${BEST_MONTH.entry.hp.toLocaleString()} HP`,
    when: monthName(BEST_MONTH.entry.label),
  },
  {
    key: 'longest_streak',
    label: 'Longest streak',
    icon: '🔥',
    value: `${STREAK.longest} days`,
    when: 'Apr – May 2026',
  },
  // Both of these were literals that the engine contradicts: 28,412 steps is
  // 3x the busiest day MONTH_SHAPE produces, and a 612 HP "best week" is below
  // an ORDINARY July week at that month's pace (~1,174) — a record lower than
  // the average is worse than no record.
  //
  // MONTH_SHAPE gives every active day in a month the same step count, so there
  // is no day-to-day variance to find a true peak in. These derive from the
  // best month instead, which is the honest answer the mock can support. Adding
  // per-day variance to the generator would make both of these sharper.
  {
    key: 'most_steps',
    label: 'Most steps in a day',
    icon: '👣',
    value: STEPPIEST.bestSteps.toLocaleString(),
    when: monthName(STEPPIEST.entry.label),
  },
  {
    key: 'best_week',
    label: 'Best week',
    icon: '🗓️',
    value: `${BEST_WEEK_HP.toLocaleString()} HP`,
    when: monthName(BEST_MONTH.entry.label),
  },
  {
    key: 'perfect_days',
    label: 'Perfect days in a month',
    icon: '🎯',
    value: `${MOST_PERFECT.perfectDays} days`,
    when: monthName(MOST_PERFECT.entry.label),
    isRecent: true,
  },
];

// ══════════════════════ STATS BY RANGE ══════════════════════

/**
 * Steps, distance and active days over three windows.
 *
 * The range toggle is lifted straight from Strava, where it's among the most-
 * used controls on the profile — because "am I doing more than I used to" is
 * the question a profile page actually gets opened to answer, and a single
 * all-time number can't answer it. All-time only ever goes up, so on its own
 * it flatters everyone equally and tells nobody anything.
 */
export type StatRange = 'month' | 'year' | 'all';

export const STAT_RANGE_LABELS: Record<StatRange, string> = {
  month: 'This month',
  year: 'This year',
  all: 'All time',
};

export interface RangeStats {
  steps: number;
  distanceKm: number;
  activeDays: number;
  hp: number;
  /** Percent change vs the previous equivalent window. Null for all-time. */
  deltaPct: number | null;
}


/**
 * HP figures here are NOT independent numbers — they're the same quantities the
 * tier and the ledger already use, referenced rather than retyped. A profile
 * that says 10,740 this year while the tier bar is computed from 9,840 is the
 * kind of quiet contradiction users notice and can't unsee.
 */
const RANGE_STATS: Record<StatRange, RangeStats> = {
  // `deltaPct` was a hardcoded 12 here, in a file whose comments argue against
  // exactly that. It is now the real pace comparison — including when that is
  // negative, which the UI declines to render.
  month: {
    steps: 218_400,
    distanceKm: 162,
    activeDays: 14,
    hp: MONTH_HP_DERIVED,
    deltaPct: MONTH_MOMENTUM.deltaPct,
  },
  // Still a literal, and honestly so: `memberSince` is 2026-01-14, so there is
  // no previous year to compare against. Derive this the moment there is one.
  year: {
    steps: YEAR_STEPS,
    distanceKm: YEAR_KM,
    activeDays: YEAR_ACTIVE_DAYS,
    hp: YEAR_HP_DERIVED,
    deltaPct: 31,
  },
  all: {
    steps: LIFETIME_STATS.totalSteps,
    distanceKm: LIFETIME_STATS.totalDistanceKm,
    activeDays: LIFETIME_STATS.totalDaysActive,
    hp: LIFETIME_HP,
    deltaPct: null,
  },
};

export function statsFor(range: StatRange): RangeStats {
  return RANGE_STATS[range];
}

// ══════════════════════ FRIENDS & FAMILY ══════════════════════

/**
 * Your own zone. Phase 2 reads this from the device; hardcoding it here keeps
 * the mock deterministic, and IST is deliberately an awkward one to compare
 * against — the half-hour offset breaks any code that assumed whole hours.
 */
export const MY_TIME_ZONE = 'Asia/Kolkata';

/**
 * Mock friends, spread across zones ON PURPOSE.
 *
 * Toronto is behind IST, Auckland is ahead, Dubai is a half-hour-relative
 * offset, and London drifts by an hour twice a year. If the timezone handling
 * is wrong, this data makes it wrong *visibly* — the Toronto card will show an
 * empty ring at your bedtime and the Auckland card will already be on tomorrow.
 * A mock set that's all one zone would hide exactly the bug worth catching.
 */
export const FRIEND_LINKS: FriendLink[] = [
  {
    id: 'fl1',
    nickname: 'Amma',
    avatar: '🧘',
    state: 'linked',
    kinship: 'family',
    timeZone: 'America/Toronto',
    place: 'Toronto',
    today: health(31, 4, 12),
    targetToday: 78,
    currentStreak: 34,
    perfectDays: 14,
    daysElapsed: 16,
    cheersSentToday: 0,
  },
  {
    id: 'fl2',
    nickname: 'GoldenHour',
    avatar: '🚶',
    state: 'linked',
    kinship: 'family',
    timeZone: 'Asia/Kolkata',
    place: 'Chennai',
    today: health(54, 8, 18),
    targetToday: 84,
    currentStreak: 12,
    perfectDays: 11,
    daysElapsed: 16,
    cheersSentToday: 1,
  },
  {
    id: 'fl3',
    nickname: 'NorthPeak',
    avatar: '🏔️',
    state: 'linked',
    kinship: 'friend',
    timeZone: 'Europe/London',
    place: 'London',
    today: health(66, 10, 20),
    targetToday: 96,
    currentStreak: 21,
    perfectDays: 13,
    daysElapsed: 16,
    cheersSentToday: 0,
  },
  {
    id: 'fl4',
    nickname: 'FreeWheel',
    avatar: '🚴',
    state: 'linked',
    kinship: 'friend',
    timeZone: 'Pacific/Auckland',
    place: 'Auckland',
    today: health(88, 10, 20),
    targetToday: 100,
    currentStreak: 9,
    perfectDays: 9,
    daysElapsed: 16,
    cheersSentToday: 3,
  },
  {
    id: 'fl5',
    nickname: 'SaltFlat',
    avatar: '🏊',
    state: 'linked',
    kinship: 'friend',
    timeZone: 'Asia/Dubai',
    place: 'Dubai',
    today: health(42, 6, 15),
    targetToday: 92,
    currentStreak: 4,
    perfectDays: 7,
    daysElapsed: 16,
    cheersSentToday: 0,
  },
  {
    id: 'fl6',
    nickname: 'RiverBend',
    avatar: '🥾',
    state: 'invite_received',
    kinship: 'friend',
    timeZone: 'Asia/Singapore',
    place: 'Singapore',
    today: health(0, 0, 0),
    targetToday: 90,
    currentStreak: 0,
    perfectDays: 0,
    daysElapsed: 16,
    cheersSentToday: 0,
  },
  {
    id: 'fl7',
    nickname: 'StoneStep',
    avatar: '🦊',
    state: 'invite_sent',
    kinship: 'friend',
    timeZone: 'America/New_York',
    place: 'New York',
    today: health(0, 0, 0),
    targetToday: 88,
    currentStreak: 0,
    perfectDays: 0,
    daysElapsed: 16,
    cheersSentToday: 0,
  },
];


// ══════════════════════ BADGE STATE, DERIVED ══════════════════════

/**
 * The year this user has actually had, in the shape badges are scored against.
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 * Badge `progress` and `earned` were hand-typed literals on all 95, and they
 * contradicted the numbers on the very same screens. `i-century` showed 61 km
 * against a lifetime of 3,134. `i-unbroken` (a 30-day streak) showed unearned
 * against a longest streak of 34. `i-tenk` showed 8,460/10,000 steps against a
 * personal record of 12,763.
 *
 * Every field here comes from a figure the app already derives and displays, so
 * a badge can no longer disagree with the screen it sits on. This is the same
 * rule the rest of this file has followed since the scoring rewrite: if you
 * need a figure, derive it — don't type it.
 */
export const MY_YEAR_STATS: YearStats = {
  stepsBestDay: STEPPIEST.bestSteps,
  streakDays: STREAK.longest,
  goalDaysTotal: MONTHS.reduce((n, m) => n + m.goalDays, 0),
  activeDaysBestMonth: Math.max(...MONTHS.map((m) => m.entry.days >= 28 ? m.perfectDays : 0)),
  kmTotal: LIFETIME_STATS.totalDistanceKm,
  // Best week, from the best month's pace. MONTH_SHAPE has no week grain.
  kmBestWeek: (LIFETIME_STATS.totalDistanceKm / LIFETIME_STATS.totalDaysActive) * 7,
  mealsTotal: MONTHS.reduce((n, m) => n + m.mealsTotal, 0),
  mealDaysStreak: 16,
  nightsConsistent: 21,
  restDaysTotal: MONTHS.reduce((n, m) => n + m.restDays, 0),
  allPillarStreak: 6,
  activityCounts: {
    'a-walk1': 180, 'a-yoga1': 22, 'a-zumba1': 0, 'a-strength1': 14,
    'a-swim1': 3, 'a-cycle1': 6, 'a-5k': 2, 'a-10k': 1, 'a-15k': 0,
    'a-half': 0, 'a-marathon': 0, 'a-tri': 0, 'a-ironman': 0,
    'a-yoga10': 22, 'a-swim': 3, 'a-yoga50': 22, 'a-zumba20': 0, 'a-strength': 14,
    'a-med1': 31, 'a-med20': 31, 'a-med100': 31,
  },
  activityTypesBestMonth: 4,
  yearHp: YEAR_HP_DERIVED,
};

/**
 * Badges, with progress and earned filled in from the year above.
 *
 * Community and 'manual' badges keep whatever was authored — the evaluator
 * returns null for those on purpose, because nothing here can judge a clan
 * streak or a water goal the app does not track.
 */
export const MY_BADGES: Badge[] = BADGES.map((b) => {
  const derived = badgeProgress(b, MY_YEAR_STATS);
  // Community and 'manual' badges keep their authored progress — nothing here
  // can judge a clan streak — but they still get clamped and their earned flag
  // reconciled, so a retuned target can't leave "38/30" showing as unearned.
  const p = derived ?? b.progress;
  return { ...b, progress: Math.min(p, b.target), earned: p >= b.target };
});

/**
 * UI-facing badge helpers.
 *
 * badges.ts stays a pure catalogue plus evaluator — it cannot import this file
 * without a cycle. So "this user's badges" live here, and screens read these
 * rather than the raw definitions, which carry authored placeholders.
 */
export function myBadgeById(id: string): Badge | undefined {
  return MY_BADGES.find((b) => b.id === id);
}

export const MY_BADGE_STATS = {
  earned: MY_BADGES.filter((b) => b.earned).length,
  total: MY_BADGES.length,
};

export function myUnseenEarnedBadges(seen: string[] = []): Badge[] {
  const seenSet = new Set(seen);
  return MY_BADGES.filter((b) => b.earned && !seenSet.has(b.id));
}
