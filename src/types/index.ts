
/** Bengaluru rollout zones. Pincode-level boards come later; see SPEC.md. */
export type Zone = 'north' | 'east' | 'south' | 'west';

export const ZONE_LABELS: Record<Zone, string> = {
  north: 'North Bengaluru',
  east: 'East Bengaluru',
  south: 'South Bengaluru',
  west: 'West Bengaluru',
};

/**
 * Age bands for targets and leaderboards. 'youth' is modelled but not open for
 * signup — see MIN_SIGNUP_AGE in data/ageTargets.ts and the DPDP note in
 * PRODUCT-NOTES.md.
 */
export type AgeBand = 'youth' | 'adult' | 'midlife' | 'mature' | 'senior';

/**
 * The rungs of the one progression ladder. Defined here rather than in
 * data/tiers.ts so that anything recording a tier (month history, backups, the
 * ledger) references the same union and can't drift out of step with it.
 * Shares its vocabulary with badge rarity on purpose — see data/tiers.ts.
 */
export type TierKey = 'rookie' | 'regular' | 'rare' | 'epic' | 'mythic';

export interface UserProfile {
  /** Private. Never shown to other users — see data/identity.ts. */
  name: string;
  /**
   * PUBLIC identity. The only thing other users ever see, on every board and
   * clan roster. Set once at signup and immutable afterwards.
   */
  nickname?: string;
  avatar: string;
  pincode: string;
  areaName: string;
  zone: Zone;
  dailyGoal: number;
  notificationsEnabled: boolean;
  /**
   * Whether the coach may speak on Today.
   *
   * Optional so profiles saved before the coach existed keep working — treat
   * `undefined` as on. It defaults to on because a coach nobody has opted into
   * is a coach nobody discovers; it is dismissible per-nudge and switchable off
   * here for anyone who would rather the app said nothing.
   */
  coachEnabled?: boolean;
  /**
   * Badge ids whose celebration has already been shown.
   *
   * This is what makes "celebrate when a badge is earned" real rather than a
   * timer: the popup fires for earned badges NOT in this list, and each one is
   * added as it is dismissed. Optional so profiles saved before it existed
   * still load — see useNewBadges for how a first run avoids 29 popups.
   */
  seenBadgeIds?: string[];
  /**
   * Birth year drives the age band and daily targets. Year only — a full date
   * of birth is more personal data than the targets actually need.
   */
  birthYear?: number;
  /**
   * Height and weight refine the effort model so points are fair across body
   * sizes. Never displayed back to the user as BMI, a category, or a
   * judgment — see effortMultiplier() in data/ageTargets.ts for why.
   */
  heightCm?: number;
  weightKg?: number;
  /**
   * Weight over time, newest last. PRIVATE — never leaves the device except in
   * the user's own Google Drive backup, and never appears on any leaderboard,
   * clan roster or shared view.
   */
  weightLog?: WeightEntry[];
}

export interface WeightEntry {
  /** YYYY-MM-DD */
  date: string;
  kg: number;
}

export type SessionType = 'walk' | 'run' | 'cycle';

export type SessionStatus = 'verified' | 'unverified';

/**
 * A workout recorded start-to-finish inside the app. Because the app controls
 * the recording window and samples continuously, these carry far stronger
 * provenance than a step total that simply appears in HealthKit after the fact.
 * Only verified sessions count toward monthly/annual prize rankings.
 */
export interface GeoPoint {
  lat: number;
  lng: number;
}

/**
 * Two independent distance measurements for the same session. Steps come from
 * the pedometer, GPS from location sampling. Agreement between them is a much
 * stronger signal than either alone — a shaken phone produces steps with no
 * corresponding GPS movement, and GPS spoofing produces distance with no
 * plausible step cadence.
 */
export interface DistanceCheck {
  /** Distance derived from step count and stride length. */
  sensorKm: number;
  /** Distance derived from the GPS trace. */
  gpsKm: number;
  /** Absolute % difference between the two. */
  variancePct: number;
  /** Within tolerance for the activity type. */
  agrees: boolean;
  /** Set when GPS was unavailable — indoor treadmill, tunnel, permission denied. */
  gpsUnavailable?: boolean;
}

export interface WorkoutSession {
  id: string;
  type: SessionType;
  status: SessionStatus;
  startedAt: string;
  durationSec: number;
  steps: number;
  distanceKm: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  /**
   * Active energy, as MEASURED by the watch — expenditure, not intake.
   *
   * The calorie rule in docs/PRODUCT-NOTES.md is about food and body
   * judgment: the app must never count what someone eats or grade a meal.
   * Energy burned during a recorded workout is a sensor reading like heart
   * rate, and it belongs to Heart. It must never appear anywhere near Soul,
   * where it would turn a meal photo into a calorie ledger.
   */
  activeKcal?: number;
  /** Simplified GPS trace, used for the route preview and distance check. */
  route?: GeoPoint[];
  distanceCheck?: DistanceCheck;
  /** Points earned toward the verified monthly/annual boards. */
  points: number;
}

/**
 * The three things the app tracks. Everything on Today is organised by these.
 * Named for the point currencies they feed: Heart (movement), Soul (meals),
 * Mind (sleep). See src/data/points.ts for the icons, colours and weights.
 */
export type Pillar = 'heart' | 'soul' | 'mind';

export interface SleepNight {
  date: string;
  totalMinutes: number;
  deepMinutes?: number;
  remMinutes?: number;
  bedtime: string;
  wakeTime: string;
}

/** A daytime sleep. Flat-scored — see NAP_POINTS in scoring.ts. */
export interface SleepNap {
  start: string;
  end: string;
  minutes: number;
}

export interface SleepSummary {
  lastNight: SleepNight;
  /** Daytime sleeps today. Never scored by duration. */
  naps: SleepNap[];
  last7Nights: { day: string; minutes: number }[];
  targetMinutes: number;
  avgMinutes: number;
  /**
   * Bedtime regularity, 0-100. Deliberately the headline sleep metric rather
   * than duration: consistency is behaviour a person can actually change, and
   * scoring duration turns a bad night into a punishment. See PRODUCT-NOTES.md.
   */
  consistencyScore: number;
  source: string;
}

export interface PillarStatus {
  key: Pillar;
  label: string;
  icon: string;
  /** 0-1 for the ring. */
  progress: number;
  value: string;
  detail: string;
  color: string;
}

export type FriendStatus = 'friend' | 'pending' | 'suggested';

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  areaName: string;
  status: FriendStatus;
  streak: number;
  /** Verified sessions together in the last 30 days. */
  sessionsTogether: number;
}

/**
 * A co-workout claim. Bonus points require BOTH sessions to overlap in time and
 * in space — otherwise "workout together" becomes the easiest points exploit in
 * the app (two friends tapping start from different cities).
 */
export interface CoWorkoutCheck {
  buddyId: string;
  buddyName: string;
  overlapMinutes: number;
  maxDistanceApartM: number;
  confirmed: boolean;
  reason?: string;
}

export type MealVerdict = 'verified' | 'review' | 'rejected';

/**
 * Signals collected when a meal photo is captured. Ordered roughly by how much
 * they actually protect against real cheating — see PRODUCT-NOTES.md. Note that
 * `c2paAiFlag` is a useful positive signal but a worthless negative one:
 * credentials are stripped by most upload paths and by any screenshot.
 */
export interface MealVerification {
  /** Captured through the in-app camera rather than picked from the gallery. */
  inAppCapture: boolean;
  /** iOS App Attest / Android Play Integrity passed — genuine app, real device. */
  deviceAttested: boolean;
  /** Seconds between capture and upload. Large gaps are suspicious. */
  uploadDelaySec: number;
  /** Perceptual hash matched an earlier upload, by anyone. */
  duplicateOfId?: string;
  /** C2PA Content Credentials explicitly declare AI generation. */
  c2paAiFlag?: boolean;
  verdict: MealVerdict;
  reason?: string;
}

export interface MealPost {
  id: string;
  loggedAt: string;
  label: string;
  emoji: string;
  points: number;
  verification: MealVerification;
}

/**
 * One hour of the day. Read retroactively from HealthKit / Health Connect,
 * which record continuously at OS level — no live session and no battery cost
 * to us. `sessionSteps` is the portion that fell inside a recorded workout.
 */
export interface HourlyMovement {
  hour: number;
  steps: number;
  sessionSteps: number;
  activeMinutes: number;
}

export interface DayMovement {
  date: string;
  hours: HourlyMovement[];
  /** Longest stretch of consecutive low-movement hours while awake. */
  longestIdleStreakHours: number;
}

/**
 * Cardio fitness. Read from the watch (Apple "Cardio Fitness", Samsung/Garmin
 * VO2max) rather than typed by the user — a self-entered number is unverifiable
 * and would undermine the whole point of verified sessions.
 */
/**
 * What the watch hands over that isn't tied to one workout.
 *
 * Everything here is MEASURED and imported. Nothing is self-reported and
 * nothing describes a body: no weight, no composition, no calorie figure.
 * docs/PRODUCT-NOTES.md treats that as a hard line rather than a preference,
 * and a screen that lists every metric the watch offers is exactly where it
 * would get crossed by accident.
 */
export interface FitnessVitals {
  vo2Max?: number;
  vo2MaxUpdatedAt?: string;
  restingHeartRate?: number;
  /** Heart rate variability, in milliseconds. */
  hrvMs?: number;
  /** How far the heart rate dropped in the minute after the last workout. */
  cardioRecoveryBpm?: number;
  /** Breaths per minute, measured during sleep. */
  respiratoryRate?: number;
  /** Where the reading came from, shown in the UI so users know it wasn't guessed. */
  source: string;
}

/**
 * The state of the link to the watch.
 *
 * Phase 1 mocks the sync itself, but the SHAPE is the real one: a source, a
 * timestamp, and nothing else. The Session screen shows the timestamp because
 * a screen made entirely of imported data has to say how old that data is —
 * otherwise a stale reading looks identical to a fresh one.
 */
export interface WatchSync {
  source: string;
  /** ISO timestamp of the last successful sync. */
  lastSyncedAt: string;
}

/** Prize-eligible board: ranked on points from verified sessions only. */
export interface VerifiedEntry {
  id: string;
  name: string;
  avatar: string;
  points: number;
  sessionCount: number;
  activeMinutes: number;
  isSelf?: boolean;
}

export interface StreakInfo {
  current: number;
  longest: number;
  freezeDaysAvailable: number;
  freezeDaysUsedThisMonth: number;
  last7Days: { date: string; hitGoal: boolean; isRestDay: boolean }[];
}

/**
 * One month of history. Leagues and divisions are gone, so a month records
 * what was actually earned and which tier it left you in.
 */
export interface MonthHistoryEntry {
  /** YYYY-MM */
  month: string;
  label: string;
  hp: number;
  /** Tier held at the end of that month. */
  tier: TierKey;
  /** Set when this month is where the tier was first reached. */
  reachedTier?: boolean;
  /** Days that counted toward `hp`. The current month is partial. */
  days: number;
  /**
   * True when this month's HP *per day* beat the month before it.
   *
   * Per day, not total — otherwise every partial month reads as a collapse.
   * Undefined for the first month, which has nothing to improve on. Never set
   * to false-as-a-signal: a month that didn't improve simply isn't marked.
   */
  improvedOnPrev?: boolean;
}
