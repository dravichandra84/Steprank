/**
 * Scoring economy simulation.
 *
 * Runs a full year, day by day, for four archetypes through the REAL exported
 * scoring functions — not a re-implementation. If this disagrees with the app,
 * the app is what's wrong.
 *
 * Run with:  npm run simulate
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 * The tier thresholds were set by hand and never checked against behaviour.
 * The result: Mythic needed 24,000 HP, which at the documented "good day" rate
 * of 65 HP works out at 369 days — in a 365-day year. Meanwhile the scoring
 * curve penalised high volume, so a professional athlete scored below an office
 * worker. Neither problem is visible by reading the constants; both are obvious
 * the moment you simulate a year.
 *
 * Keep this runnable. It is the regression check for any future tuning.
 */

import { dailyTargetFor, ageFromBirthYear, ageBandFor } from '../src/data/ageTargets';
// The mock data the UI renders, so the invariants below can check it agrees
// with the engine. Importing it here is deliberate: this script is the only
// automated check this repo has, and mockData drift is what it kept missing.
import {
  MY_HEALTH, MONTH_HP, YEAR_HP, LIFETIME_HP, MONTH_HISTORY,
  TODAY_STEPS, MOVEMENT_TOTALS, ZONE_PEOPLE, MY_CLAN_MEMBERS,
} from '../src/data/mockData';
import {
  DAILY_CAP_MULTIPLE,
  HEART_CAP,
  PERFECT_DAY,
  scoreDay,
  scoreMonth,
  scoreYear,
  type MonthScore,
  streakDays,
  mindPoints,
} from '../src/data/scoring';
import { TIERS, tierFor } from '../src/data/tiers';
import { multiplierFor } from '../src/data/multiplier';
import {
  ACTIVITIES, MONTHLY_BONUS_CEILING, ENDURANCE_KINDS, allowanceFor,
  type ActivityKind,
} from '../src/data/activities';
import {
  BADGES,
  BADGE_BONUS_HP,
  RARITY_ORDER,
  YearStats,
  evaluateBadges,
} from '../src/data/badges';
import { LIFETIME_STATS, MY_BADGES, monthMomentum } from '../src/data/mockData';
import { coachNudge } from '../src/data/coach';

// ── helpers ────────────────────────────────────────────────────────────────

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const fmt = (n: number) => n.toLocaleString('en-US');
const pad = (s: string, n: number) => s.padEnd(n);
const rpad = (s: string, n: number) => s.padStart(n);

/** Deterministic PRNG so runs are reproducible — same generator the app uses. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Archetype {
  name: string;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  /** Typical steps on an active day. */
  baseSteps: number;
  /** +/- variation as a fraction of baseSteps. */
  variance: number;
  /** Probability a WEEKDAY is active. */
  activeChance: number;
  /** Probability a weekend day is active. Defaults to activeChance. */
  weekendChance?: number;
  /** Bedtime consistency 0-100. */
  sleepConsistency: number;
  /** Probability of logging each of the 2 daily meals. */
  mealChance: number;
  /** Races/classes claimed per month, by activity kind. */
  monthlyActivities: Partial<Record<ActivityKind, number>>;
  /** Verified clan-event check-ins per month. */
  clanEventsPerMonth: number;
}

const ARCHETYPES: Archetype[] = [
  {
    name: 'Casual',
    birthYear: 1990, heightCm: 170, weightKg: 72,
    // ── WHAT "CASUAL" MEANS ───────────────────────────────────────────────
    // Someone who skips a few days and most weekends, but who DOES reach
    // their target on the days they turn out. The old figures — 5,000 steps
    // ± 40% against an 8,571 target — peaked at 7,000, which meant this
    // archetype never hit its goal once in 365 days. Every goal-gated badge
    // was therefore unreachable for the user the app calls Casual, including
    // the ROOKIE badge "hit your daily goal once".
    baseSteps: 8900, variance: 0.3, activeChance: 0.80, weekendChance: 0.20,
    sleepConsistency: 68, mealChance: 0.45,
    // A year is long enough to try a few things, even casually.
    monthlyActivities: { yoga: 3, meditation: 3, strength: 2, park_walk: 2, zumba: 1, swim: 1, ride: 1 },
    clanEventsPerMonth: 1,
  },
  {
    name: 'Committed',
    birthYear: 1990, heightCm: 175, weightKg: 74,
    baseSteps: 10000, variance: 0.25, activeChance: 0.85,
    sleepConsistency: 75, mealChance: 0.6,
    monthlyActivities: { yoga: 4, meditation: 6, strength: 4, run_5k: 1, swim: 2, zumba: 1, ride: 1, park_walk: 2 },
    clanEventsPerMonth: 2,
  },
  {
    name: 'Athlete',
    birthYear: 1994, heightCm: 178, weightKg: 70,
    baseSteps: 25000, variance: 0.3, activeChance: 0.93,
    sleepConsistency: 85, mealChance: 0.8,
    monthlyActivities: { run_10k: 3, strength: 6, swim: 4, run_5k: 4, yoga: 4, meditation: 8, zumba: 1, ride: 2, park_walk: 2, run_15k: 1, half_marathon: 1 },
    clanEventsPerMonth: 4,
  },
  {
    name: 'Professional',
    birthYear: 1996, heightCm: 180, weightKg: 68,
    baseSteps: 35000, variance: 0.25, activeChance: 0.97,
    sleepConsistency: 95, mealChance: 0.95,
    // The endurance allowances bite here: marathon/triathlon/ironman are
    // 12x a YEAR for this band, i.e. one a month and no more.
    monthlyActivities: {
      run_10k: 3, run_15k: 2, half_marathon: 2,
      marathon: 1, strength: 8, swim: 8, ride: 6,
      yoga: 4, zumba: 1, park_walk: 2, run_5k: 4, triathlon: 1, ironman: 1,
    },
    clanEventsPerMonth: 6,
  },
];

// ── the simulation ─────────────────────────────────────────────────────────

interface YearResult {
  name: string;
  target: number;
  months: MonthScore[];
  yearTotal: number;
  bestDay: number;
  medianDay: number;
  cappedDays: number;
  activeDays: number;
  longestStreak: number;
  bonusSplit: { activity: number; badge: number; clan: number };
  badges: ReturnType<typeof evaluateBadges>;
}

/**
 * A year of an archetype's activities, keyed by the badge ids that count them.
 *
 * Badges name an activity ladder by id (`a-yoga10`, `a-strength`), so this maps
 * the archetype's monthly plan onto those ids rather than making the evaluator
 * know about archetypes.
 */
function activityCountsFor(a: Archetype): Record<string, number> {
  const per = (k: string) => (a.monthlyActivities as Record<string, number>)[k] ?? 0;
  const yoga = per('yoga') * 12;
  const strength = per('strength') * 12;
  const swim = per('swim') * 12;
  const zumba = per('zumba') * 12;
  const meditation = per('meditation') * 12;
  const ride = per('ride') * 12;
  const walks = per('park_walk') * 12 + 120; // everyday walks, not just clan ones

  return {
    'a-walk1': walks, 'a-yoga1': yoga, 'a-zumba1': zumba, 'a-strength1': strength,
    'a-swim1': swim, 'a-cycle1': ride,
    'a-yoga10': yoga, 'a-yoga50': yoga, 'a-zumba20': zumba,
    'a-med1': meditation, 'a-med20': meditation, 'a-med100': meditation,
    'a-strength': strength, 'a-swim': swim,
    'a-5k': per('run_5k') * 12, 'a-10k': per('run_10k') * 12,
    'a-15k': per('run_15k') * 12, 'a-half': per('half_marathon') * 12,
    'a-marathon': per('marathon') * 12, 'a-tri': per('triathlon') * 12,
    'a-ironman': per('ironman') * 12,
  };
}

function simulate(a: Archetype, seed = 42): YearResult {
  const rand = mulberry32(seed);
  const age = ageFromBirthYear(a.birthYear, new Date('2026-06-15'));
  const target = dailyTargetFor(age, a.heightCm, a.weightKg);

  // Activity bonus for one month, gated by each activity's REAL allowance for
  // this archetype's age band — not the raw `monthlyCap`. Endurance events are
  // allowed per year, so their monthly share is limit/windowMonths; going
  // through allowanceFor is what makes the age scaling visible in these totals
  // instead of being quietly bypassed by the simulation.
  const band = ageBandFor(age);
  const rawActivityBonus = Object.entries(a.monthlyActivities).reduce((sum, [kind, count]) => {
    const def = ACTIVITIES[kind as ActivityKind];
    const { limit, windowMonths } = allowanceFor(kind as ActivityKind, band);
    const claims = Math.min(count ?? 0, limit / windowMonths);
    return sum + claims * def.bonusHp;
  }, 0);
  const activityBonus = Math.min(rawActivityBonus, MONTHLY_BONUS_CEILING);

  // Clan events: +20% of a target day each, verified check-in.
  const clanBonus = Math.round(a.clanEventsPerMonth * PERFECT_DAY * 0.2);

  const months: MonthScore[] = [];
  const allDays: number[] = [];
  let cappedDays = 0;
  let activeDays = 0;

  // What the year produces, in the shape badges are judged against. Collected
  // as we go so the badge outcome is a RESULT of the simulated behaviour
  // rather than a number typed into the archetype — which is what it was.
  const dayFlags: { hitGoal: boolean; isRestDay: boolean }[] = [];
  let dayOfWeek = 0;
  const monthlyActiveCounts: number[] = [];
  let stepsBestDay = 0;
  let stepsTotal = 0;
  let mealsTotal = 0;
  let goalDaysTotal = 0;
  let restDaysTotal = 0;
  let mealDayRun = 0;
  let mealDaysStreak = 0;
  let allPillarRun = 0;
  let allPillarStreak = 0;
  let nightsRun = 0;
  let nightsConsistent = 0;

  const monthInputs: { dailyTotals: number[]; activeDays: number }[] = [];

  for (let m = 0; m < 12; m++) {
    const dailyTotals: number[] = [];
    let monthActive = 0;

    for (let d = 0; d < DAYS_IN_MONTH[m]; d++) {
      // ── A WEEK HAS A SHAPE ──────────────────────────────────────────────
      // This used to be a flat `rand() < activeChance` for every day, which
      // scatters the gaps at random. Real weeks are structured, and "skips a
      // few days and most weekends" is a pattern, not a coin flip — a random
      // 65% produces clumps of three missed days where a real weekday-runner
      // never misses three in a row. That difference is what decides whether
      // a 7- or 14-day streak is reachable at all.
      dayOfWeek = (dayOfWeek + 1) % 7;
      const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
      const chance = isWeekend ? a.weekendChance ?? a.activeChance : a.activeChance;
      const isActive = rand() < chance;

      // Occasional big day — a long walk, a day out. Real distributions have
      // a tail; without one, no user ever reaches a "biggest day" badge.
      const bigDay = isActive && rand() < 0.06;
      const steps = isActive
        ? Math.round(a.baseSteps * (bigDay ? 1.7 : 1) * (1 + (rand() - 0.5) * 2 * a.variance))
        : Math.round(a.baseSteps * 0.15);

      const meals = (rand() < a.mealChance ? 1 : 0) + (rand() < a.mealChance ? 1 : 0);
      const sleep = Math.max(0, Math.min(100, a.sleepConsistency + (rand() - 0.5) * 20));

      const day = scoreDay({ steps, target, sleepConsistency: sleep, mealsLogged: meals });
      dailyTotals.push(day.total);
      allDays.push(day.total);
      if (day.capped) cappedDays++;

      // A day counts toward a streak when it reached the target, not merely
      // when it was "active" — the old loop used activity, which is why a
      // Casual who never once hit goal still showed a 7-day streak.
      const hitGoal = steps >= target.steps;
      // An inactive day is taken as a deliberate rest day. streakDays() bridges
      // one and breaks on two, so this cannot inflate a run indefinitely.
      dayFlags.push({ hitGoal, isRestDay: !isActive });

      if (hitGoal) goalDaysTotal++;
      stepsBestDay = Math.max(stepsBestDay, steps);
      stepsTotal += steps;
      mealsTotal += meals;
      if (!isActive) restDaysTotal++;

      mealDayRun = meals > 0 ? mealDayRun + 1 : 0;
      mealDaysStreak = Math.max(mealDaysStreak, mealDayRun);

      allPillarRun = day.heart > 0 && day.mind > 0 && day.soul > 0 ? allPillarRun + 1 : 0;
      allPillarStreak = Math.max(allPillarStreak, allPillarRun);

      // 60 is the app's own 'steady' bar, the same number Today shows.
      nightsRun = sleep >= 60 ? nightsRun + 1 : 0;
      nightsConsistent = Math.max(nightsConsistent, nightsRun);

      if (isActive) { monthActive++; activeDays++; }
    }
    monthlyActiveCounts.push(monthActive);

    monthInputs.push({ dailyTotals, activeDays: monthActive });
  }

  const longestStreak = streakDays(dayFlags);

  // ── Two passes, because one badge depends on the year total ─────────────
  // `i-mythic` is scored on year HP, and badge HP feeds the year. So score the
  // year once without badge grants, evaluate against that, then score again
  // with the grants included.
  const scoreAll = (badgePerMonth: number) =>
    monthInputs.map((mi) =>
      scoreMonth({
        dailyTotals: mi.dailyTotals,
        activeDays: mi.activeDays,
        streakDays: Math.min(longestStreak, 28),
        activityBonusHp: activityBonus,
        badgeBonusHp: badgePerMonth,
        clanBonusHp: clanBonus,
      })
    );

  const baseYear = scoreYear(scoreAll(0));

  const yearStats: YearStats = {
    stepsBestDay,
    streakDays: longestStreak,
    goalDaysTotal,
    activeDaysBestMonth: Math.max(...monthlyActiveCounts),
    kmTotal: stepsTotal * 0.0007,
    kmBestWeek: (stepsTotal * 0.0007 / 365) * 7,
    mealsTotal,
    mealDaysStreak,
    nightsConsistent,
    restDaysTotal,
    allPillarStreak,
    activityCounts: activityCountsFor(a),
    activityTypesBestMonth: Object.keys(a.monthlyActivities).length,
    yearHp: baseYear,
  };

  const badges = evaluateBadges(yearStats);
  const totalBadgeHp = badges.earned.reduce((sum, b) => sum + BADGE_BONUS_HP[b.rarity], 0);
  const badgePerMonth = Math.round(totalBadgeHp / 12);
  months.push(...scoreAll(badgePerMonth));

  const sorted = [...allDays].sort((x, y) => x - y);
  return {
    name: a.name,
    target: target.steps,
    months,
    yearTotal: scoreYear(months),
    bestDay: Math.max(...allDays),
    medianDay: sorted[Math.floor(sorted.length / 2)],
    cappedDays,
    activeDays,
    longestStreak,
    bonusSplit: {
      activity: activityBonus * 12,
      badge: badgePerMonth * 12,
      clan: clanBonus * 12,
    },
    badges,
  };
}

// ── invariants ─────────────────────────────────────────────────────────────

function checkInvariants(): { pass: boolean; lines: string[] } {
  const lines: string[] = [];
  let pass = true;
  const ok = (name: string, cond: boolean, detail: string) => {
    lines.push(`  ${cond ? 'PASS' : 'FAIL'}  ${pad(name, 46)} ${detail}`);
    if (!cond) pass = false;
  };

  const t = dailyTargetFor(32, 175, 72);

  // 1. A perfect ordinary day is exactly 100.
  const perfect = scoreDay({ steps: t.steps, target: t, sleepConsistency: 100, mealsLogged: 2 });
  ok('perfect ordinary day = 100 HP', perfect.total === PERFECT_DAY, `got ${perfect.total}`);

  // 2. Monotonic: more steps must NEVER score less. This is the property the
  //    old inverted-U violated and the entire reason it was removed.
  let monotonic = true;
  let prev = -1;
  let firstBreak = '';
  for (let steps = 0; steps <= 120000; steps += 500) {
    const v = scoreDay({ steps, target: t, sleepConsistency: 80, mealsLogged: 2 }).total;
    if (v < prev) {
      monotonic = false;
      if (!firstBreak) firstBreak = `drops at ${fmt(steps)} steps (${prev} -> ${v})`;
    }
    prev = v;
  }
  ok('more steps never scores less', monotonic, firstBreak || 'monotonic 0-120k steps');

  // 3. The daily cap actually binds.
  const huge = scoreDay({ steps: 200000, target: t, sleepConsistency: 100, mealsLogged: 2 });
  ok('daily cap enforced', huge.total === t.dailyCap, `${huge.total} = cap ${t.dailyCap}`);
  ok('spoofing buys nothing beyond the cap',
     scoreDay({ steps: 1_000_000, target: t, sleepConsistency: 100, mealsLogged: 2 }).total === huge.total,
     '1M steps = 200k steps');

  // 4. Heart alone cannot fill a capped day — the other pillars stay relevant.
  const stepsOnly = scoreDay({ steps: 500000, target: t, sleepConsistency: 0, mealsLogged: 0 });
  ok('steps alone < full capped day', stepsOnly.total < t.dailyCap,
     `${stepsOnly.total} < ${t.dailyCap} (heart cap ${HEART_CAP})`);

  // 5. Multiplier bounds.
  ok('multiplier bounded 1.0-2.0',
     multiplierFor(0, 0).value === 1 && multiplierFor(99, 99).value === 2,
     `${multiplierFor(0, 0).value} .. ${multiplierFor(99, 99).value}`);

  // 6. A month cannot exceed its theoretical maximum.
  const maxMonth = scoreMonth({
    dailyTotals: Array(31).fill(t.dailyCap),
    activeDays: 31, streakDays: 31,
    activityBonusHp: MONTHLY_BONUS_CEILING, badgeBonusHp: 0, clanBonusHp: 0,
  });
  const bound = 31 * t.dailyCap * 2 + MONTHLY_BONUS_CEILING;
  ok('month <= cap x days x 2 + ceiling', maxMonth.total <= bound,
     `${fmt(maxMonth.total)} <= ${fmt(bound)}`);

  // 7. The mock data the UI actually renders must agree with itself.
  //
  //    These are not scoring properties — they are anti-drift checks on
  //    mockData.ts, and they are here because the alternative is finding out
  //    on a device. Every one of them was FAILING before the values were
  //    derived: the Leaderboard header showed 660 HP for the month while
  //    Today's footer showed 2,164, and Profile claimed more lifetime HP than
  //    the user could have earned since joining. Same app, same screen-swipe
  //    apart, different numbers.
  ok('UI: month pillars sum to the month total',
     MY_HEALTH.heart + MY_HEALTH.soul + MY_HEALTH.mind === MY_HEALTH.total,
     `${MY_HEALTH.heart}+${MY_HEALTH.soul}+${MY_HEALTH.mind} = ${MY_HEALTH.total}`);
  ok('UI: leaderboard HP === Today month HP',
     MY_HEALTH.total === MONTH_HP, `${fmt(MY_HEALTH.total)} vs ${fmt(MONTH_HP)}`);
  ok('UI: year === sum of month history',
     YEAR_HP === MONTH_HISTORY.reduce((s, m) => s + m.hp, 0), `${fmt(YEAR_HP)} HP`);
  ok('UI: lifetime >= year', LIFETIME_HP >= YEAR_HP,
     `${fmt(LIFETIME_HP)} >= ${fmt(YEAR_HP)}`);
  ok('UI: today ring === hourly breakdown',
     TODAY_STEPS === MOVEMENT_TOTALS.total, `${fmt(TODAY_STEPS)} steps`);

  // 8. The user must sit MID-PACK on their own board.
  //
  //    docs/SPEC.md: mock data where the user is #1 hides the retention
  //    problem the gamification design exists to solve — percentile framing and
  //    the improvement board are untestable from the top of the ladder. This
  //    check exists because deriving the month total silently promoted the user
  //    to #1, and nothing caught it until it was on a screen.
  const board = ZONE_PEOPLE.south;
  const myRank = board.findIndex((p) => p.isSelf) + 1;
  const pct = myRank / board.length;
  ok('UI: user is mid-pack, not #1', myRank > 1 && pct > 0.2 && pct < 0.8,
     `rank ${myRank}/${board.length} (${Math.round(pct * 100)}th percentile)`);

  // 9b. The clan roster shows the user beside teammates, so their row has to
  //     be the SAME number the rest of the app shows — it was a literal 660.
  const me = MY_CLAN_MEMBERS.find((m) => m.id === 'self')!;
  const clanRank = [...MY_CLAN_MEMBERS].sort((a, b) => b.monthHp - a.monthHp)
    .findIndex((m) => m.id === 'self') + 1;
  ok('UI: clan row === leaderboard HP', me.monthHp === MY_HEALTH.total,
     `${fmt(me.monthHp)} vs ${fmt(MY_HEALTH.total)}`);
  ok('UI: user is mid-table in their clan',
     clanRank > 1 && clanRank < MY_CLAN_MEMBERS.length,
     `${clanRank} of ${MY_CLAN_MEMBERS.length}`);

  // 9. Endurance age-scaling must actually bite on the ONE-per-month events.
  //
  //    marathon/triathlon/ironman all had monthlyCap 1, so the old
  //    `Math.max(1, Math.floor(1 * scale))` returned 1 for every band and a
  //    70-year-old got the same Ironman allowance as a 25-year-old. It scaled
  //    only the two milder events, which is where the code looked correct.
  const adultIron = allowanceFor('ironman', 'adult');
  const seniorIron = allowanceFor('ironman', 'senior');
  ok('endurance scales for the 1/month events',
     seniorIron.limit < adultIron.limit,
     `ironman: adult ${adultIron.label}, senior ${seniorIron.label}`);
  ok('endurance never locks an age band out',
     (['adult', 'midlife', 'mature', 'senior'] as const).every(
       (b) => ENDURANCE_KINDS.every((k) => allowanceFor(k, b).limit >= 1)
     ),
     'every band keeps at least one claim');

  return { pass, lines };
}

// ── report ─────────────────────────────────────────────────────────────────

console.log('\n' + '='.repeat(78));
console.log('  STEPRANK SCORING SIMULATION — one year, real scoring functions');
console.log('='.repeat(78));

console.log(`\nPERFECT DAY ${PERFECT_DAY} HP   DAILY CAP ${PERFECT_DAY * DAILY_CAP_MULTIPLE} HP   HEART CAP ${HEART_CAP}\n`);

console.log('INVARIANTS');
const inv = checkInvariants();
inv.lines.forEach((l) => console.log(l));
console.log(`\n  ${inv.pass ? 'ALL INVARIANTS PASS' : '*** INVARIANT FAILURE ***'}\n`);

const results = ARCHETYPES.map((a) => simulate(a));

console.log('='.repeat(78));
console.log('ARCHETYPES\n');
console.log(
  pad('', 14) + rpad('target', 8) + rpad('med day', 9) + rpad('best', 7) +
  rpad('active', 8) + rpad('streak', 8) + rpad('capped', 8)
);
for (const r of results) {
  console.log(
    pad(r.name, 14) + rpad(fmt(r.target), 8) + rpad(String(r.medianDay), 9) +
    rpad(String(r.bestDay), 7) + rpad(`${r.activeDays}/365`, 8) +
    rpad(String(r.longestStreak), 8) + rpad(String(r.cappedDays), 8)
  );
}

console.log('\n' + '-'.repeat(78));
console.log('YEAR TOTALS AND TIER\n');
console.log(
  pad('', 14) + rpad('earned', 10) + rpad('activity', 10) + rpad('badge', 9) +
  rpad('clan', 8) + rpad('YEAR', 10) + '  tier'
);
for (const r of results) {
  const earned = r.months.reduce((s, m) => s + m.multiplied, 0);
  const tier = tierFor(r.yearTotal);
  console.log(
    pad(r.name, 14) + rpad(fmt(earned), 10) + rpad(fmt(r.bonusSplit.activity), 10) +
    rpad(fmt(r.bonusSplit.badge), 9) + rpad(fmt(r.bonusSplit.clan), 8) +
    rpad(fmt(r.yearTotal), 10) + `  ${tier.icon} ${tier.name}`
  );
}

console.log('\n' + '-'.repeat(78));
console.log('CURRENT TIER THRESHOLDS\n');
for (const t of TIERS) {
  const who = results.filter((r) => tierFor(r.yearTotal).key === t.key).map((r) => r.name);
  console.log(
    `  ${t.icon} ${pad(t.name, 10)} ${rpad(fmt(t.minYearHp), 8)} HP   ${who.join(', ') || '—'}`
  );
}

const pro = results.find((r) => r.name === 'Professional')!;
const casual = results.find((r) => r.name === 'Casual')!;
const proTier = tierFor(pro.yearTotal);
const casualTier = tierFor(casual.yearTotal);

console.log('\n' + '='.repeat(78));
console.log('GOAL CHECK\n');
console.log(`  Professional reaches Mythic : ${proTier.key === 'mythic' ? 'YES' : `NO — ${proTier.name}`}`);
console.log(`  Casual stays below Mythic    : ${casualTier.key !== 'mythic' ? 'YES' : 'NO'}`);
console.log(`  Professional year total      : ${fmt(pro.yearTotal)} HP`);
console.log(`  Mythic threshold             : ${fmt(TIERS[TIERS.length - 1].minYearHp)} HP`);
console.log('='.repeat(78) + '\n');

// ══════════════════════════════════════════════════════════════════════════
// MONTH MOMENTUM + COACH INVARIANTS
//
// Both features make claims that are easy to break silently: momentum must be
// calendar-independent, and the coach must put rest above everything. Neither
// is visible in a screenshot when it regresses — a wrong momentum figure still
// renders, and a coach that stops recommending rest just looks quieter.
// ══════════════════════════════════════════════════════════════════════════

const checks: { label: string; pass: boolean; detail: string }[] = [];

// ══════════════════════════════════════════════════════════════════════════
// BADGES EARNED, BY ARCHETYPE
//
// These counts are RESULTS now, not settings. The archetype used to declare
// `badgesEarned: { rookie: 12, regular: 2 }` and the simulation simply believed
// it, so "a casual user reaches most of Rare" could never be checked. Each
// badge is evaluated against the year the loop above actually produced.
//
// Community and 'manual' badges are excluded — they depend on other people, or
// on something the app does not measure — so the denominators below are the
// judgeable ones, not the full 95.
// ══════════════════════════════════════════════════════════════════════════

console.log('\n' + '='.repeat(78));
console.log('BADGES EARNED (judgeable only)\n');
console.log('  ' + pad('', 14) + RARITY_ORDER.map((r) => pad(r, 10)).join(''));
for (const r of results) {
  const row = RARITY_ORDER.map((k) => {
    const g = r.badges.byRarity[k];
    return pad(`${g.earned}/${g.judgeable}`, 10);
  }).join('');
  console.log('  ' + pad(r.name, 14) + row);
}

const casualBadges = results.find((x) => x.name === 'Casual')!.badges.byRarity;
const share = (k: keyof typeof casualBadges) =>
  casualBadges[k].judgeable === 0 ? 1 : casualBadges[k].earned / casualBadges[k].judgeable;

checks.push({
  // Not 100%: the one miss is "finish a 5K", and never entering a race is a
  // choice a casual user is entitled to make, not a wall the ladder puts up.
  label: 'Casual clears nearly all rookie',
  pass: share('rookie') >= 0.95,
  detail: `${casualBadges.rookie.earned}/${casualBadges.rookie.judgeable}`,
});
checks.push({
  label: 'Casual clears most regular',
  pass: share('regular') >= 0.8,
  detail: `${casualBadges.regular.earned}/${casualBadges.regular.judgeable}`,
});
checks.push({
  label: 'Casual clears most rare',
  pass: share('rare') >= 0.7,
  detail: `${casualBadges.rare.earned}/${casualBadges.rare.judgeable}`,
});
checks.push({
  label: 'Casual gets a few epic',
  pass: casualBadges.epic.earned >= 1 && casualBadges.epic.earned <= 6,
  detail: `${casualBadges.epic.earned}/${casualBadges.epic.judgeable}`,
});
checks.push({
  label: 'Casual reaches no mythic',
  pass: casualBadges.mythic.earned === 0,
  detail: `${casualBadges.mythic.earned}/${casualBadges.mythic.judgeable}`,
});
checks.push({
  label: 'Casual still lands in Rare',
  pass: tierFor(casual.yearTotal).key === 'rare',
  detail: `${fmt(casual.yearTotal)} HP -> ${tierFor(casual.yearTotal).name}`,
});

if (process.env.BADGE_DEBUG) {
  const cas = results.find((x) => x.name === 'Casual')!;
  const got = new Set(cas.badges.earned.map((b) => b.id));
  for (const r of RARITY_ORDER) {
    const missed = BADGES.filter(
      (b) => b.rarity === r && b.metric !== 'community' && b.metric !== 'manual' && !got.has(b.id)
    );
    const won = BADGES.filter((b) => b.rarity === r && got.has(b.id));
    console.log(`\n${r.toUpperCase()}  missed: ` + (missed.map((b) => `${b.id}(${b.target}${b.unit})`).join(' ') || 'none'));
    if (r === 'mythic' || r === 'epic') console.log(`${r.toUpperCase()}  won:    ` + won.map((b) => b.id).join(' '));
  }
}

// ── Badge derivation ──────────────────────────────────────────────────────
// The two that visibly disagreed with the app before progress was derived.
{
  const over = MY_BADGES.filter((b) => !b.earned && b.progress > b.target);
  checks.push({
    label: 'No badge overshoots its target',
    pass: over.length === 0,
    detail: over.length ? over.map((b) => b.id).join(', ') : 'none',
  });

  const century = MY_BADGES.find((b) => b.id === 'i-century')!;
  checks.push({
    label: 'Distance badge matches lifetime',
    pass: century.earned === LIFETIME_STATS.totalDistanceKm >= century.target,
    detail: `${LIFETIME_STATS.totalDistanceKm} km lifetime, badge ${century.progress}/${century.target}`,
  });
}

// ── Naps ──────────────────────────────────────────────────────────────────
// Naps add to Mind, but can never push the pillar past its own budget, and
// never score by duration. See NAP_POINTS.
{
  const perfect = mindPoints(100, 0);
  const withNaps = mindPoints(100, 3);
  checks.push({
    label: 'Naps never exceed the Mind budget',
    pass: perfect === 20 && withNaps === 20,
    detail: `perfect night ${perfect}, plus 3 naps ${withNaps}`,
  });
  checks.push({
    label: 'Naps add on a poor night',
    pass: mindPoints(0, 2) === 4 && mindPoints(0, 9) === 4,
    detail: `2 naps ${mindPoints(0, 2)}, 9 naps ${mindPoints(0, 9)} (capped)`,
  });
}

console.log('\n' + '='.repeat(78));
console.log('MOMENTUM & COACH INVARIANTS\n');


// 1. Pace is calendar-independent. A 16-day month and a 31-day month running at
//    the SAME points per day must read 0%, not -48%. This is the whole reason
//    monthMomentum compares pace instead of totals.
{
  const perDay = 150;
  const partial = perDay * 16;
  const full = perDay * 31;
  const pace = Math.round((partial / 16 / (full / 31) - 1) * 100);
  const naive = Math.round((partial / full - 1) * 100);
  checks.push({
    label: 'Pace ignores month length',
    pass: pace === 0,
    detail: `pace ${pace}% (raw totals would say ${naive}%)`,
  });
}

// 2. The real month history agrees with itself.
{
  const m = monthMomentum();
  const recomputed = Math.round(
    ((MONTH_HISTORY[0].hp / m.daysThisMonth) / (MONTH_HISTORY[1].hp / m.daysLastMonth) - 1) * 100
  );
  checks.push({
    label: 'monthMomentum matches history',
    pass: m.deltaPct === recomputed && m.improving === m.deltaPct > 0,
    detail: `${m.deltaPct}% over ${m.daysThisMonth}d vs ${m.daysLastMonth}d, improving=${m.improving}`,
  });
}

// 3. Rest outranks a nearly-complete day. This is PRODUCT-NOTES #7 and the one
//    rule that makes it a coach rather than a nag.
{
  const heavy = {
    hour: 14,
    todayPoints: 95,
    idealPoints: 100,
    streakDays: 14,
    freezeDaysAvailable: 2,
    activeDaysLast7: 7,
    idleHours: 4,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    weather: { goodToGo: true, icon: '☀️', advice: 'Cooling off. Good time for a walk', caution: false, extreme: false, tempC: 26 },
    isRestDay: false,
  };
  const n = coachNudge(heavy);
  checks.push({
    label: 'Rest outranks "almost done"',
    pass: n?.kind === 'rest',
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

// 4. Before 6am the coach says nothing about today's total.
{
  const dawn = {
    hour: 5,
    todayPoints: 0,
    idealPoints: 100,
    streakDays: 3,
    freezeDaysAvailable: 1,
    activeDaysLast7: 3,
    idleHours: 0,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    weather: { goodToGo: true, icon: '☀️', advice: 'Good window before it warms up', caution: false, extreme: false, tempC: 24 },
    isRestDay: false,
  };
  const n = coachNudge(dawn);
  // The rule is "say nothing about today's TOTAL before 6am", not "say nothing
  // at all" — a coach that is invisible to anyone who opens the app at night
  // may as well not exist. So a pre-dawn nudge is allowed, provided it makes no
  // claim about progress. `quiet` and `rest` qualify; the rest do not.
  const PROGRESS_KINDS = ['close', 'idle', 'window', 'celebrate', 'streak_save'];
  checks.push({
    label: 'No progress talk before 6am',
    pass: n === null || !PROGRESS_KINDS.includes(n.kind),
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

// 5. Silence is reachable. A coach that always speaks is a coach nobody reads.
{
  const quiet = {
    hour: 19,
    todayPoints: 40,
    idealPoints: 100,
    streakDays: 2,
    freezeDaysAvailable: 0,
    activeDaysLast7: 2,
    idleHours: 0,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    // A calm evening, not a wet one: rain and heat are cautions now, and a
    // caution always speaks. Silence has to be reachable on an ordinary day.
    weather: { goodToGo: true, icon: '⛅', advice: 'Cool and calm out there', caution: false, extreme: false, tempC: 22 },
    isRestDay: false,
  };
  checks.push({
    label: 'Silence is reachable',
    pass: coachNudge(quiet) === null,
    detail: 'quiet evening produces no nudge',
  });
}

// 6. A weather caution outranks progress talk. "Take water" matters more than
//    "12 points to go", and the coach is the only place either is said now
//    that the Today header no longer carries a weather line of its own.
{
  const hot = {
    hour: 13,
    todayPoints: 88,
    idealPoints: 100,
    streakDays: 2,
    freezeDaysAvailable: 0,
    activeDaysLast7: 2,
    idleHours: 0,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    weather: { goodToGo: true, icon: '⛅', advice: 'Hottest part of the day — take water', caution: true, extreme: false, tempC: 28 },
    isRestDay: false,
  };
  const n = coachNudge(hot);
  checks.push({
    label: 'Caution outranks progress',
    pass: n?.kind === 'conditions',
    detail: `got ${n?.kind ?? 'null'} (close would have been "12 points off")`,
  });
}

// 7. Yoga/breathing is offered on a rest day — and it is the ONE nudge that
//    suggests something the watch can't start by itself, so without it the
//    gentler half of the product is something the coach never mentions.
{
  const resting = {
    hour: 11,
    todayPoints: 20,
    idealPoints: 100,
    streakDays: 4,
    freezeDaysAvailable: 1,
    activeDaysLast7: 4,
    idleHours: 0,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    weather: { goodToGo: true, icon: '⛅', advice: 'Cool and calm out there', caution: false, extreme: false, tempC: 22 },
    isRestDay: true,
  };
  const n = coachNudge(resting);
  checks.push({
    label: 'Rest day offers a practice',
    pass: n?.kind === 'practice',
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

// 8. But it never displaces a nearly-complete day. Someone twelve points off
//    wants to hear that, not a suggestion to sit down.
{
  const nearlyThere = {
    hour: 16,
    todayPoints: 88,
    idealPoints: 100,
    streakDays: 4,
    freezeDaysAvailable: 0,
    activeDaysLast7: 6,
    idleHours: 0,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    weather: { goodToGo: true, icon: '⛅', advice: 'Cooling off. Good time for a walk', caution: false, extreme: false, tempC: 26 },
    isRestDay: false,
  };
  const n = coachNudge(nearlyThere);
  checks.push({
    label: 'Practice yields to "almost done"',
    pass: n?.kind === 'close',
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

// 9. ...but rest still outranks the weather. A storm is a reason to train
//    indoors; ten days on the trot is a reason to stop entirely.
{
  const stormyAndSpent = {
    hour: 13,
    todayPoints: 40,
    idealPoints: 100,
    streakDays: 14,
    freezeDaysAvailable: 1,
    activeDaysLast7: 7,
    idleHours: 0,
    dayIndex: 231,
    dayUp: null,
    monthUpPct: null,
    weather: { goodToGo: false, icon: '⛈️', advice: 'Indoor session is the better call', caution: true, extreme: false, tempC: 24 },
    isRestDay: false,
  };
  const n = coachNudge(stormyAndSpent);
  checks.push({
    label: 'Rest outranks a caution',
    pass: n?.kind === 'rest',
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

// 10. Extreme weather outranks every progress nudge. 38 degrees is not the
//     moment to hear that you are 12 points off a full day.
{
  const scorching = {
    hour: 13, todayPoints: 88, idealPoints: 100, streakDays: 2,
    freezeDaysAvailable: 0, activeDaysLast7: 2, idleHours: 0, dayIndex: 231,
    dayUp: 20, monthUpPct: 14,
    weather: { goodToGo: true, icon: '☀️', advice: 'Hottest part of the day — take water', caution: true, extreme: true, tempC: 38 },
    isRestDay: false,
  };
  const n = coachNudge(scorching);
  checks.push({
    label: 'Extreme weather outranks all',
    pass: n?.kind === 'extreme',
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

// 11. THE RULE THAT MATTERS: the coach cannot report a downturn, because it is
//     never handed one. `dayUp` and `monthUpPct` are null unless genuinely up,
//     so there is no code path that could say "you are behind yesterday".
{
  const slipping = {
    hour: 15, todayPoints: 20, idealPoints: 100, streakDays: 1,
    freezeDaysAvailable: 0, activeDaysLast7: 1, idleHours: 0, dayIndex: 231,
    dayUp: null, monthUpPct: null,
    weather: { goodToGo: true, icon: '⛅', advice: 'Cooling off. Good time for a walk', caution: false, extreme: false, tempC: 26 },
    isRestDay: false,
  };
  const n = coachNudge(slipping);
  const PROGRESS = ['day_up', 'month_up'];
  checks.push({
    label: 'Never reports a downturn',
    pass: n === null || !PROGRESS.includes(n.kind),
    detail: `got ${n?.kind ?? 'null'} on a slow day`,
  });
}

// 12. But it DOES say so when the day is genuinely ahead.
{
  const ahead = {
    hour: 15, todayPoints: 40, idealPoints: 100, streakDays: 1,
    freezeDaysAvailable: 0, activeDaysLast7: 1, idleHours: 0, dayIndex: 231,
    dayUp: 18, monthUpPct: null,
    weather: { goodToGo: false, icon: '☁️', advice: 'Cool and calm out there', caution: false, extreme: false, tempC: 21 },
    isRestDay: false,
  };
  const n = coachNudge(ahead);
  checks.push({
    label: 'Says so when the day is ahead',
    pass: n?.kind === 'day_up',
    detail: `got ${n?.kind ?? 'null'}`,
  });
}

for (const c of checks) {
  console.log(`  ${c.pass ? 'PASS' : 'FAIL'}  ${pad(c.label, 32)} ${c.detail}`);
}
console.log('='.repeat(78) + '\n');

if (checks.some((c) => !c.pass)) {
  console.error('Invariant broken — see FAIL above.');
  process.exit(1);
}
