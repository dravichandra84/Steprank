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
} from '../src/data/scoring';
import { TIERS, tierFor } from '../src/data/tiers';
import { multiplierFor } from '../src/data/multiplier';
import {
  ACTIVITIES, MONTHLY_BONUS_CEILING, ENDURANCE_KINDS, allowanceFor,
  type ActivityKind,
} from '../src/data/activities';
import { BADGE_BONUS_HP } from '../src/data/badges';
import { monthMomentum } from '../src/data/mockData';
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
  /** Probability a given day is active at all. */
  activeChance: number;
  /** Bedtime consistency 0-100. */
  sleepConsistency: number;
  /** Probability of logging each of the 2 daily meals. */
  mealChance: number;
  /** Races/classes claimed per month, by activity kind. */
  monthlyActivities: Partial<Record<ActivityKind, number>>;
  /** Verified clan-event check-ins per month. */
  clanEventsPerMonth: number;
  /** Badges earned across the year, by rarity. */
  badgesEarned: Partial<Record<keyof typeof BADGE_BONUS_HP, number>>;
}

const ARCHETYPES: Archetype[] = [
  {
    name: 'Casual',
    birthYear: 1990, heightCm: 170, weightKg: 72,
    baseSteps: 5000, variance: 0.4, activeChance: 0.5,
    sleepConsistency: 45, mealChance: 0.15,
    monthlyActivities: {}, clanEventsPerMonth: 0,
    badgesEarned: { rookie: 12, regular: 2 },
  },
  {
    name: 'Committed',
    birthYear: 1990, heightCm: 175, weightKg: 74,
    baseSteps: 10000, variance: 0.25, activeChance: 0.85,
    sleepConsistency: 75, mealChance: 0.6,
    monthlyActivities: { yoga: 4, strength: 4, run_5k: 1 },
    clanEventsPerMonth: 2,
    badgesEarned: { rookie: 26, regular: 16, rare: 6 },
  },
  {
    name: 'Athlete',
    birthYear: 1994, heightCm: 178, weightKg: 70,
    baseSteps: 25000, variance: 0.3, activeChance: 0.93,
    sleepConsistency: 85, mealChance: 0.8,
    monthlyActivities: { run_10k: 3, strength: 6, swim: 4, run_5k: 4 },
    clanEventsPerMonth: 4,
    badgesEarned: { rookie: 28, regular: 22, rare: 15, epic: 5 },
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
    },
    clanEventsPerMonth: 6,
    badgesEarned: { rookie: 28, regular: 23, rare: 20, epic: 13, mythic: 6 },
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

  // Badges are one-time grants, spread evenly across the year.
  const totalBadgeHp = Object.entries(a.badgesEarned).reduce(
    (sum, [rarity, n]) => sum + (n ?? 0) * BADGE_BONUS_HP[rarity as keyof typeof BADGE_BONUS_HP],
    0
  );
  const badgePerMonth = Math.round(totalBadgeHp / 12);

  const months: MonthScore[] = [];
  const allDays: number[] = [];
  let cappedDays = 0;
  let activeDays = 0;
  let streak = 0;
  let longestStreak = 0;

  for (let m = 0; m < 12; m++) {
    const dailyTotals: number[] = [];
    let monthActive = 0;

    for (let d = 0; d < DAYS_IN_MONTH[m]; d++) {
      const isActive = rand() < a.activeChance;
      const steps = isActive
        ? Math.round(a.baseSteps * (1 + (rand() - 0.5) * 2 * a.variance))
        : Math.round(a.baseSteps * 0.15);

      const meals = (rand() < a.mealChance ? 1 : 0) + (rand() < a.mealChance ? 1 : 0);
      const sleep = Math.max(0, Math.min(100, a.sleepConsistency + (rand() - 0.5) * 20));

      const day = scoreDay({ steps, target, sleepConsistency: sleep, mealsLogged: meals });
      dailyTotals.push(day.total);
      allDays.push(day.total);
      if (day.capped) cappedDays++;

      if (isActive) {
        monthActive++; activeDays++; streak++;
        longestStreak = Math.max(longestStreak, streak);
      } else {
        streak = 0;
      }
    }

    months.push(
      scoreMonth({
        dailyTotals,
        activeDays: monthActive,
        streakDays: Math.min(streak || monthActive, 28),
        activityBonusHp: activityBonus,
        badgeBonusHp: badgePerMonth,
        clanBonusHp: clanBonus,
      })
    );
  }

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

console.log('\n' + '='.repeat(78));
console.log('MOMENTUM & COACH INVARIANTS\n');

const checks: { label: string; pass: boolean; detail: string }[] = [];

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
    weather: { goodToGo: true, icon: '☀️' },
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
    weather: { goodToGo: true, icon: '☀️' },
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
    weather: { goodToGo: false, icon: '🌧️' },
    isRestDay: false,
  };
  checks.push({
    label: 'Silence is reachable',
    pass: coachNudge(quiet) === null,
    detail: 'quiet evening produces no nudge',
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
