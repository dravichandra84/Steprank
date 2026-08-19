import { colors } from '../theme/theme';
import { TIERS } from './tiers';

/** The Mythic threshold, from the one place it is defined. */
const MYTHIC_HP = TIERS[TIERS.length - 1].minYearHp;

/**
 * Badge ladder.
 *
 * ── THE SHAPE, AND WHY ────────────────────────────────────────────────────
 * Deliberately front-loaded. The count per tier falls away as difficulty
 * climbs:
 *
 *     ROOKIE  ████████████████████████████████   28   day one / week one
 *     REGULAR ████████████████████████           23   first fortnight
 *     RARE    ██████████████████                 20   you're committed
 *     EPIC    ███████████████                    16   few people get here
 *     MYTHIC  ████████                            9   almost nobody
 *
 * ── EVERY BADGE IS MEASURED ───────────────────────────────────────────────
 * Each carries a `metric` naming the quantity its `target` applies to, and
 * `badgeProgress()` scores it against a `YearStats`. Progress used to be a
 * hand-typed literal on all 95 and drifted badly — a 61km badge beside a
 * 3,134km lifetime. `scripts/simulate.ts` now asserts what a year of each
 * archetype actually earns, so the ladder is a test rather than a claim.
 *
 * A ladder whose first rung is "walk 100km" loses everyone in week one. Early
 * wins cost nothing and convert a curious installer into a returning user, so
 * the widest tier is the one you can clear on your first day. The top tiers
 * then gate on CONSISTENCY rather than volume, so the endgame rewards showing
 * up rather than having free time.
 *
 * Split into INDIVIDUAL and COMMUNITY. Community badges can only be earned
 * with other people, which makes them the recruiting surface — you literally
 * cannot complete your collection alone.
 *
 * Every badge carries `howTo`: the concrete steps to actually get it. A badge
 * you can see but can't work out how to earn is just a locked box, and locked
 * boxes are demotivating rather than aspirational.
 * ──────────────────────────────────────────────────────────────────────────
 */

export type BadgeRarity = 'rookie' | 'regular' | 'rare' | 'epic' | 'mythic';
export type BadgeScope = 'individual' | 'community';
/** Which point type a badge belongs to. 'all' spans more than one. */
export type BadgePillar = 'heart' | 'soul' | 'mind' | 'all';

export interface BadgeTierMeta {
  key: BadgeRarity;
  label: string;
  tagline: string;
  color: string;
}

export const RARITY: Record<BadgeRarity, BadgeTierMeta> = {
  rookie: { key: 'rookie', label: 'ROOKIE', tagline: 'Day one stuff', color: colors.primary },
  regular: { key: 'regular', label: 'REGULAR', tagline: 'A week or two in', color: colors.electric },
  rare: { key: 'rare', label: 'RARE', tagline: "Now you're trying", color: colors.mind },
  epic: { key: 'epic', label: 'EPIC', tagline: 'Few people get here', color: colors.hype },
  mythic: { key: 'mythic', label: 'MYTHIC', tagline: 'Almost nobody', color: colors.gold },
};

/**
 * Which measured quantity a badge's `target` applies to.
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 * A badge used to carry `target` and a free-text `unit` and nothing saying
 * WHICH quantity the target was about — 26 of 95 had no unit at all and the
 * rest spanned 25 different unit strings. So no code could evaluate a badge,
 * and `progress` was a hand-typed literal on every one of them. They drifted
 * badly: a 61 km badge sat beside a 3,134 km lifetime, and a 30-day-streak
 * badge showed unearned against a longest streak of 34.
 *
 * With a metric attached, progress is derived and the simulation can check
 * whether a year of a given behaviour actually earns a badge — which is what
 * makes "a casual user reaches most of Rare" a test rather than a claim.
 *
 * Two values are deliberately NOT derivable:
 *   'community' — depends on other people (clan streaks, titles, roster size)
 *   'manual'    — measures something the app does not track yet (water goal,
 *                 pincodes visited). Naming them is honest; faking a number
 *                 for them would not be.
 */
export type BadgeMetric =
  | 'once'
  | 'steps_best_day'
  | 'streak_days'
  /** Cumulative days at goal across the year, not consecutive. */
  | 'goal_days_total'
  | 'active_days_month'
  | 'km_total'
  | 'km_week'
  | 'meals_total'
  | 'meal_days_streak'
  | 'nights_consistent'
  | 'rest_days_total'
  | 'all_pillar_streak'
  | 'activity_count'
  | 'activity_types_month'
  | 'year_hp'
  | 'community'
  | 'manual';

export interface Badge {
  id: string;
  /** What `target` measures. See BadgeMetric. */
  metric: BadgeMetric;
  name: string;
  /** The joke. Shown under the name — this is the bit people screenshot. */
  flavour: string;
  /** One-line unlock condition, for dense list rows. */
  requirement: string;
  /** The actual steps to earn it. Shown on the detail screen. */
  howTo: string[];
  /** Optional nudge — a shortcut, or the thing people get wrong. */
  tip?: string;
  icon: string;
  rarity: BadgeRarity;
  scope: BadgeScope;
  pillar: BadgePillar;
  earned: boolean;
  /** Human date, shown on earned badges the way Apple Fitness does. */
  earnedOn?: string;
  progress: number;
  target: number;
  unit: string;
  heldByPct: number;
}

const B = (b: Badge) => b;

export const BADGES: Badge[] = [
  // ═══════════════════════ INDIVIDUAL · ROOKIE ═══════════════════════
  // The widest tier in the app. Most of these fall out of simply setting the
  // app up and using it once, which is the point.

  B({
    id: 'i-boot', metric: 'once', pillar: 'all', name: 'Boot Sequence',
    flavour: 'Everyone starts somewhere. You started here.',
    requirement: 'Connect your watch',
    howTo: [
      'Open Settings → All-day tracking.',
      'Allow StepRank to read from Apple Health or Health Connect.',
      'Your steps appear on Today within a minute.',
    ],
    tip: 'No watch? Your phone counts steps too — you still get this one.',
    icon: '🔌', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '14 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 98,
  }),
  B({
    id: 'i-nametag', metric: 'once', pillar: 'all', name: 'Name Tag',
    flavour: 'A nickname and a face. You exist now.',
    requirement: 'Choose your nickname and avatar',
    howTo: [
      'Pick a nickname at signup — it is the only name others ever see.',
      'Choose any avatar from the grid.',
    ],
    tip: 'Your nickname is permanent, so pick one you will still like in a year.',
    icon: '🏷️', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '14 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 99,
  }),
  B({
    id: 'i-number', metric: 'once', pillar: 'heart', name: 'Know Your Number',
    flavour: 'Your target is not 10,000. It is yours.',
    requirement: 'See your personal daily target',
    howTo: [
      'Enter your birth year during signup.',
      'Open Today and read the ideal-day card.',
    ],
    tip: 'Your target is scaled to your age, so you only ever compete with people on the same one.',
    icon: '🎚️', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '14 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 96,
  }),
  B({
    id: 'i-thousand', metric: 'once', pillar: 'heart', name: 'Four Figures',
    flavour: 'One thousand steps. It counts. It all counts.',
    requirement: '1,000 steps in a day',
    howTo: [
      'Walk about ten minutes at an easy pace.',
      'Steps sync automatically — nothing to press.',
    ],
    icon: '🚶', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '14 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 95,
  }),
  B({
    id: 'i-lace', metric: 'once', pillar: 'heart', name: 'Lace Up',
    flavour: 'The hardest part was the first three minutes.',
    requirement: 'Record your first workout',
    howTo: [
      'Open the Session tab.',
      'Pick Walk, Run or Cycle and hit Start.',
      'Stop when you are done — anything over five minutes counts.',
    ],
    tip: 'Recorded sessions are the only ones that count toward prizes.',
    icon: '👟', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '15 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 84,
  }),
  B({
    id: 'i-goal', metric: 'once', pillar: 'heart', name: 'Target Acquired',
    flavour: 'Your first goal. There will be many more.',
    requirement: 'Hit your daily goal once',
    howTo: [
      'Reach your age-scaled step target in a single day.',
      'Watch the Heart ring on Today close.',
    ],
    tip: 'The target is a full day, not a ceiling — going further still earns, up to the daily cap.',
    icon: '🎯', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '16 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 79,
  }),
  B({
    id: 'i-bite', metric: 'once', pillar: 'soul', name: 'First Bite',
    flavour: 'A photo of food that was actually good for you. Rare.',
    requirement: 'Log your first meal',
    howTo: [
      'Open Session → Meals today.',
      'Photograph a meal in the app.',
    ],
    tip: 'It has to be taken in-app. Camera-roll photos do not count — that is the anti-cheat.',
    icon: '🥑', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '16 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 71,
  }),
  B({
    id: 'i-lights', metric: 'once', pillar: 'mind', name: 'Lights Out',
    flavour: 'You slept. We noticed. That is the whole badge.',
    requirement: 'Record one night of sleep',
    howTo: [
      'Wear your watch to bed.',
      'Open the app the next morning to sync it.',
    ],
    tip: 'Sleep is scored on consistency, never duration. One night just gets you started.',
    icon: '🌙', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '17 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 66,
  }),
  B({
    id: 'i-scout', metric: 'once', pillar: 'all', name: 'Scout',
    flavour: 'You looked. Everybody looks.',
    requirement: 'Check the leaderboard',
    howTo: ['Open the Leaderboard tab and find your row.'],
    tip: 'Mid-pack on day one is normal — the Improving board is where new people win.',
    icon: '🔭', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '14 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 91,
  }),
  B({
    id: 'i-twoday', metric: 'streak_days', pillar: 'heart', name: 'Back For More',
    flavour: 'Day two. Statistically, this is the hard one.',
    requirement: 'Hit your goal two days running',
    howTo: [
      'Hit your daily goal.',
      'Do it again tomorrow.',
    ],
    tip: 'Two days is where a streak officially becomes a streak.',
    icon: '🔂', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '17 Jan 2026', progress: 2, target: 2, unit: 'days', heldByPct: 62,
  }),
  B({
    id: 'i-morning', metric: 'once', pillar: 'heart', name: 'Morning Person',
    flavour: 'Something happened before 9am and it was you.',
    requirement: '1,000 steps before 9am',
    howTo: [
      'Walk for ten minutes before 9am.',
      'A walk to breakfast counts.',
    ],
    icon: '☀️', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '18 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 57,
  }),
  B({
    id: 'i-evening', metric: 'once', pillar: 'heart', name: 'After Hours',
    flavour: 'The post-dinner lap. Bengaluru specialty.',
    requirement: 'A recorded walk after 7pm',
    howTo: [
      'Start a Walk session any time after 7pm.',
      'Ten minutes is plenty.',
    ],
    icon: '🌆', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 54,
  }),
  B({
    id: 'i-baseline', metric: 'once', pillar: 'mind', name: 'Baseline',
    flavour: 'A number only you will ever see.',
    requirement: 'Log your weight once',
    howTo: ['Open Profile → weight trend and enter today\'s weight.'],
    tip: 'Private forever. It never appears on a leaderboard, a clan roster, or anyone else\'s screen.',
    icon: '⚖️', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 49,
  }),
  B({
    id: 'i-restfirst', metric: 'once', pillar: 'mind', name: 'Permission To Rest',
    flavour: 'You took a day off and the app did not tell you off.',
    requirement: 'Take your first rest day',
    howTo: [
      'Mark a day as a rest day on Today.',
      'Do nothing. That is the badge.',
    ],
    tip: 'Rest days never break a streak here. That is deliberate.',
    icon: '🛋️', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '19 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 45,
  }),
  B({
    id: 's-threeday', metric: 'meal_days_streak', pillar: 'soul', name: 'Three Square',
    flavour: 'Three days of logging. The fridge has been reorganised.',
    requirement: 'Log a meal 3 days running',
    howTo: ['Photograph at least one meal a day, three days in a row.'],
    icon: '🥕', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '19 Jan 2026', progress: 3, target: 3, unit: 'days', heldByPct: 48,
  }),
  B({
    id: 'm-earlynight', metric: 'once', pillar: 'mind', name: 'Early Night',
    flavour: 'In bed before 10pm. On purpose. Voluntarily.',
    requirement: 'Bed before 10pm once',
    howTo: ['Be asleep before 10pm with your watch on.'],
    icon: '🛏️', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '20 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 41,
  }),

  // ═══════════════════════ INDIVIDUAL · REGULAR ═══════════════════════

  B({
    id: 'i-warmup', metric: 'streak_days', pillar: 'heart', name: 'Warm Up Act',
    flavour: 'Three days. The app is now slightly nervous.',
    requirement: '3-day streak',
    howTo: ['Hit your daily goal three days in a row.'],
    icon: '🌱', rarity: 'regular', scope: 'individual',
    earned: true, earnedOn: '18 Jan 2026', progress: 3, target: 3, unit: 'days', heldByPct: 44,
  }),
  B({
    id: 'i-week', metric: 'streak_days', pillar: 'heart', name: 'Seven Day Itch',
    flavour: 'A full week. This is where most people stop.',
    requirement: '7-day streak',
    howTo: ['Hit your goal seven days running.'],
    tip: 'Earn a freeze day first — it covers the one day life gets in the way.',
    icon: '🔥', rarity: 'regular', scope: 'individual',
    earned: true, earnedOn: '22 Jan 2026', progress: 7, target: 7, unit: 'days', heldByPct: 27,
  }),
  B({
    id: 'i-hattrick', metric: 'once', pillar: 'all', name: 'Hat Trick',
    flavour: 'Heart, Soul and Mind on the same day.',
    requirement: 'All three pillars in one day',
    howTo: [
      'Hit your step goal.',
      'Log at least one meal.',
      'Record that night\'s sleep.',
    ],
    tip: 'A full 100-point day needs all three. Steps alone caps you at 70.',
    icon: '🎩', rarity: 'regular', scope: 'individual',
    earned: true, earnedOn: '21 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 29,
  }),
  B({
    id: 'i-tenk', metric: 'steps_best_day', pillar: 'heart', name: 'Double Digits',
    flavour: 'The number everyone quotes and nobody hits.',
    requirement: '10,000 steps in a day',
    howTo: ['Walk 10,000 steps in a single day — roughly 90 minutes total.'],
    tip: '10k is a famous number, not your number — your own target is the one that scores a full day.',
    icon: '🔟', rarity: 'regular', scope: 'individual',
    earned: false, progress: 8460, target: 10000, unit: 'steps', heldByPct: 38,
  }),
  B({
    id: 'i-dawn', metric: 'manual', pillar: 'heart', name: 'Dawn Patrol',
    flavour: 'Bengaluru at 6am is a different city and you know it.',
    requirement: '2,000 steps before 7am, 5 times',
    howTo: ['Get 2,000 steps in before 7am on five separate mornings.'],
    icon: '🌅', rarity: 'regular', scope: 'individual',
    earned: true, earnedOn: '2 Feb 2026', progress: 5, target: 5, unit: 'mornings', heldByPct: 31,
  }),
  B({
    id: 'i-earlybird', metric: 'once', pillar: 'heart', name: 'Beat The Alarm',
    flavour: 'Up and moving before the city switched on.',
    requirement: 'Session started before 6am',
    howTo: ['Start any recorded session before 6am.'],
    icon: '⏰', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 18,
  }),
  B({
    id: 'i-nightowl', metric: 'nights_consistent', pillar: 'mind', name: 'Reformed Night Owl',
    flavour: 'Asleep before midnight. Five times. Growth.',
    requirement: 'Bed before midnight, 5 nights',
    howTo: ['Be asleep before midnight on five nights, watch on.'],
    icon: '🦉', rarity: 'regular', scope: 'individual',
    earned: false, progress: 3, target: 5, unit: 'nights', heldByPct: 22,
  }),
  B({
    id: 'm-weekrhythm', metric: 'nights_consistent', pillar: 'mind', name: 'Steady Rhythm',
    flavour: 'Seven nights, same window. Your body noticed.',
    requirement: '7 nights consistent bedtime',
    howTo: ['Go to bed within the same 45-minute window seven nights running.'],
    tip: 'Consistency is the whole score. A steady 6 hours beats a ragged 9.',
    icon: '〰️', rarity: 'regular', scope: 'individual',
    earned: false, progress: 5, target: 7, unit: 'nights', heldByPct: 17,
  }),
  B({
    id: 'm-restday', metric: 'rest_days_total', pillar: 'mind', name: 'Rest Is Training',
    flavour: 'You took a rest day and did not feel guilty. Progress.',
    requirement: 'Take 5 logged rest days',
    howTo: ['Mark five rest days across any period.'],
    icon: '💤', rarity: 'regular', scope: 'individual',
    earned: false, progress: 3, target: 5, unit: 'days', heldByPct: 20,
  }),
  B({
    id: 'i-fivefuel', metric: 'meals_total', pillar: 'soul', name: 'Meal Prep Era',
    flavour: 'Five logged meals. Someone has discovered a lunchbox.',
    requirement: 'Log 5 meals',
    howTo: ['Photograph five meals in the app.'],
    icon: '🍱', rarity: 'regular', scope: 'individual',
    earned: false, progress: 3, target: 5, unit: 'meals', heldByPct: 25,
  }),
  B({
    id: 's-greens', metric: 'meals_total', pillar: 'soul', name: 'Eat Your Greens',
    flavour: 'Your mother would like this badge very much.',
    requirement: 'Log 10 meals',
    howTo: ['Photograph ten meals.'],
    icon: '🥬', rarity: 'regular', scope: 'individual',
    earned: false, progress: 6, target: 10, unit: 'meals', heldByPct: 21,
  }),
  B({
    id: 's-breakfast', metric: 'meals_total', pillar: 'soul', name: 'Breakfast Club',
    flavour: 'You ate before 9am. Seven times. Extraordinary.',
    requirement: 'Log 7 breakfasts',
    howTo: ['Photograph a meal before 9am on seven days.'],
    icon: '🍌', rarity: 'regular', scope: 'individual',
    earned: false, progress: 4, target: 7, unit: 'breakfasts', heldByPct: 19,
  }),
  B({
    id: 's-homecook', metric: 'meals_total', pillar: 'soul', name: 'Home Cook',
    flavour: 'Cooked, photographed, eaten. In that order, hopefully.',
    requirement: 'Log 15 home-cooked meals',
    howTo: ['Tag fifteen logged meals as home-cooked.'],
    icon: '🍳', rarity: 'regular', scope: 'individual',
    earned: false, progress: 7, target: 15, unit: 'meals', heldByPct: 16,
  }),
  B({
    id: 's-hydrate', metric: 'manual', pillar: 'soul', name: 'Well Watered',
    flavour: 'Bengaluru summer respects nobody. You came prepared.',
    requirement: 'Hit your water goal 10 days',
    howTo: ['Log water and hit the daily goal on ten days.'],
    icon: '💧', rarity: 'regular', scope: 'individual',
    earned: false, progress: 5, target: 10, unit: 'days', heldByPct: 23,
  }),

  // ═══════════════════════ INDIVIDUAL · RARE ═══════════════════════

  B({
    id: 'i-fortnight', metric: 'streak_days', pillar: 'heart', name: 'Fortnight',
    flavour: 'Fourteen days. It is becoming a habit, not a phase.',
    requirement: '14-day streak',
    howTo: ['Hit your goal fourteen days running.'],
    tip: 'Fourteen consecutive days also maxes the streak half of your multiplier.',
    icon: '📈', rarity: 'rare', scope: 'individual',
    earned: false, progress: 12, target: 14, unit: 'days', heldByPct: 10,
  }),
  B({
    id: 'i-monsoon', metric: 'manual', pillar: 'heart', name: 'Monsoon Menace',
    flavour: 'It was raining sideways and you went anyway.',
    requirement: 'Session in heavy rain',
    howTo: ['Record any outdoor session while heavy rain is falling in your area.'],
    tip: 'The app checks the weather for you. No proof needed beyond turning up.',
    icon: '🌧️', rarity: 'rare', scope: 'individual',
    earned: true, earnedOn: '11 Jun 2026', progress: 1, target: 1, unit: '', heldByPct: 7,
  }),
  B({
    id: 'i-century', metric: 'km_total', pillar: 'heart', name: 'The Century',
    flavour: 'One hundred kilometres. On your own legs.',
    requirement: '100 km lifetime',
    howTo: ['Accumulate 100km of walking, running and cycling. No deadline.'],
    icon: '💯', rarity: 'rare', scope: 'individual',
    earned: false, progress: 61, target: 100, unit: 'km', heldByPct: 11,
  }),
  B({
    id: 'i-twentyk', metric: 'steps_best_day', pillar: 'heart', name: 'Twenty Thousand',
    flavour: 'A day so long your watch asked if you were okay.',
    requirement: '20,000 steps in a day',
    howTo: ['Walk 20,000 steps in one day.'],
    tip: 'Register it as an event day first — otherwise the overreach curve trims your points.',
    icon: '🌪️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 12730, target: 14000, unit: 'steps', heldByPct: 8,
  }),
  B({
    id: 'i-cartographer', metric: 'manual', pillar: 'heart', name: 'Cartographer',
    flavour: 'Steps in five pincodes. Go outside more, clearly.',
    requirement: '5 different pincodes',
    howTo: ['Record sessions in five different pincodes. Travel counts.'],
    icon: '🗺️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 2, target: 5, unit: 'pincodes', heldByPct: 5,
  }),
  B({
    id: 'i-bodyclock', metric: 'nights_consistent', pillar: 'mind', name: 'Body Clock',
    flavour: 'Same bedtime, fourteen nights. Future you says thanks.',
    requirement: '14 nights consistent bedtime',
    howTo: ['Keep bedtime inside the same window for fourteen nights.'],
    icon: '🕰️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 9, target: 14, unit: 'nights', heldByPct: 6,
  }),
  B({
    id: 'i-heatwave', metric: 'active_days_month', pillar: 'all', name: 'Heat Wave',
    flavour: 'You reached the 1.7× multiplier. Everything counts more now.',
    requirement: 'Reach 21 active days in a month',
    howTo: ['Be active on 21 days within one calendar month.'],
    tip: 'The multiplier resets on the 1st, so start early in the month.',
    icon: '🌡️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 19, target: 18, unit: 'days', heldByPct: 9,
  }),
  B({
    id: 's-fortnight', metric: 'meal_days_streak', pillar: 'soul', name: 'Two Week Table',
    flavour: 'Fourteen days of logging. This is a habit now.',
    requirement: 'Log a meal 14 days running',
    howTo: ['Photograph at least one meal a day for fourteen days.'],
    icon: '📅', rarity: 'rare', scope: 'individual',
    earned: false, progress: 8, target: 14, unit: 'days', heldByPct: 9,
  }),
  B({
    id: 's-rainbow', metric: 'meals_total', pillar: 'soul', name: 'Full Rainbow',
    flavour: 'Five colours on one plate. Genuinely impressive.',
    requirement: 'Log 5 meals with 5+ vegetables',
    howTo: ['Photograph five meals that each contain five or more vegetables.'],
    icon: '🌈', rarity: 'rare', scope: 'individual',
    earned: false, progress: 2, target: 5, unit: 'meals', heldByPct: 7,
  }),
  B({
    id: 's-local', metric: 'meals_total', pillar: 'soul', name: 'Local Flavour',
    flavour: 'Ragi, millet, curd rice. The old ways were correct.',
    requirement: 'Log 10 traditional South Indian meals',
    howTo: ['Photograph and tag ten traditional South Indian meals.'],
    icon: '🍛', rarity: 'rare', scope: 'individual',
    earned: false, progress: 4, target: 10, unit: 'meals', heldByPct: 6,
  }),

  // ═══════════════════════ INDIVIDUAL · EPIC ═══════════════════════

  B({
    id: 'i-unbroken', metric: 'streak_days', pillar: 'heart', name: 'Unbroken',
    flavour: 'Thirty days. No excuses, no gaps, no drama.',
    requirement: '30-day streak',
    howTo: ['Hit your daily goal thirty days in a row.'],
    tip: 'Bank your freeze days before you start. One bad day should not cost you a month.',
    icon: '💎', rarity: 'epic', scope: 'individual',
    earned: false, progress: 12, target: 30, unit: 'days', heldByPct: 3,
  }),
  B({
    id: 'i-fullhouse', metric: 'all_pillar_streak', pillar: 'all', name: 'Full House',
    flavour: 'All three pillars, seven days running.',
    requirement: 'All three pillars, 7 days straight',
    howTo: ['Hit steps, log a meal and record sleep — every day for a week.'],
    icon: '🎴', rarity: 'epic', scope: 'individual',
    earned: false, progress: 4, target: 7, unit: 'days', heldByPct: 2,
  }),
  B({
    id: 'i-perfectmonth', metric: 'active_days_month', pillar: 'all', name: 'Flawless',
    flavour: 'Twenty-eight active days. The 2× multiplier is yours.',
    requirement: '28 active days in one month',
    howTo: ['Be active on 28 days inside one calendar month.'],
    icon: '🏆', rarity: 'epic', scope: 'individual',
    earned: false, progress: 19, target: 28, unit: 'days', heldByPct: 1.5,
  }),
  B({
    id: 'i-legend', metric: 'manual', pillar: 'all', name: 'Local Legend',
    flavour: 'Top ten in your zone. Strangers know your avatar.',
    requirement: 'Top 10 in your zone for a month',
    howTo: ['Finish a month inside the top 10 of your area and age group.'],
    icon: '👑', rarity: 'epic', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 1,
  }),
  B({
    id: 'i-marathon', metric: 'km_week', pillar: 'heart', name: 'The Distance',
    flavour: 'Forty-two kilometres in one week.',
    requirement: '42 km in a single week',
    howTo: ['Cover 42km across any seven-day window.'],
    icon: '🏅', rarity: 'epic', scope: 'individual',
    earned: false, progress: 18, target: 42, unit: 'km', heldByPct: 2,
  }),
  B({
    id: 's-fifty', metric: 'meals_total', pillar: 'soul', name: 'Fifty Plates',
    flavour: 'Fifty logged meals. You have a photo album of lunch.',
    requirement: 'Log 50 meals',
    howTo: ['Photograph fifty meals. No time limit.'],
    icon: '🍲', rarity: 'epic', scope: 'individual',
    earned: false, progress: 11, target: 50, unit: 'meals', heldByPct: 2.5,
  }),
  B({
    id: 's-nourished', metric: 'meal_days_streak', pillar: 'soul', name: 'Nourished',
    flavour: 'Soul Points every single day for a month.',
    requirement: 'Log a meal 30 days running',
    howTo: ['Photograph a meal every day for thirty consecutive days.'],
    icon: '🌿', rarity: 'epic', scope: 'individual',
    earned: false, progress: 11, target: 30, unit: 'days', heldByPct: 1.8,
  }),
  B({
    id: 'm-monthclock', metric: 'nights_consistent', pillar: 'mind', name: 'Swiss Movement',
    flavour: 'Thirty nights of rhythm. Your body clock is a machine.',
    requirement: '30 nights consistent bedtime',
    howTo: ['Hold the same bedtime window for thirty nights.'],
    icon: '⌚', rarity: 'epic', scope: 'individual',
    earned: false, progress: 9, target: 30, unit: 'nights', heldByPct: 1.4,
  }),

  // ═══════════════════════ INDIVIDUAL · MYTHIC ═══════════════════════

  B({
    id: 'i-mythic', metric: 'year_hp', pillar: 'all', name: 'Crowned',
    flavour: 'Mythic tier. There is nothing above this. Yet.',
    requirement: 'Reach Mythic tier in a year',
    howTo: [
      'Earn Health Points steadily across the year.',
      `Cross ${MYTHIC_HP.toLocaleString()} HP before 31 December.`,
    ],
    tip: 'Tier runs on the year total and resets 1 January, so a strong finish matters.',
    icon: '🏆', rarity: 'mythic', scope: 'individual',
    // Read from TIERS, never retyped. This said 24,000 — the pre-simulation
    // threshold that tiers.ts documents as removed — so a user crossing 24,000
    // would have been handed a MYTHIC badge while sitting in Rare.
    earned: false, progress: 0, target: MYTHIC_HP, unit: 'HP', heldByPct: 0.2,
  }),
  B({
    id: 'i-ghost', metric: 'streak_days', pillar: 'heart', name: 'Ghost Runner',
    flavour: 'A full year. You are why the leaderboard has a scroll bar.',
    requirement: '365-day streak',
    howTo: ['Hit your goal every day for a year.'],
    tip: 'Freeze days are the only reason anyone has ever finished this.',
    icon: '👻', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 12, target: 365, unit: 'days', heldByPct: 0.1,
  }),
  B({
    id: 'i-kilo', metric: 'km_total', pillar: 'heart', name: 'Kilo Club',
    flavour: 'A thousand kilometres. Bengaluru to Mumbai. Twice-ish.',
    requirement: '5,000 km lifetime',
    howTo: ['Accumulate 1,000km across your whole time on StepRank.'],
    icon: '🏔️', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 61, target: 5000, unit: 'km', heldByPct: 0.3,
  }),
  B({
    id: 's-century', metric: 'meals_total', pillar: 'soul', name: 'Hundred Plates',
    flavour: 'One hundred meals. You have quietly changed how you eat.',
    requirement: 'Log 400 meals',
    howTo: ['Photograph one hundred meals.'],
    icon: '🏵️', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 11, target: 400, unit: 'meals', heldByPct: 0.4,
  }),

  // ═══════════════════════ ACTIVITIES · ROOKIE ═══════════════════════
  // One ladder per activity type, so every way of moving has something to
  // chase. Race badges gate on FINISHING, never on repetition within a month —
  // a badge rewarding four marathons in four weeks would fight the caps in
  // activities.ts and the health advice behind them.

  B({
    id: 'a-walk1', metric: 'activity_count', pillar: 'heart', name: 'First Loop',
    flavour: 'One recorded walk. The whole thing starts here.',
    requirement: 'Record 1 walk',
    howTo: ['Session tab → Walk → Start.'],
    icon: '🚶', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '15 Jan 2026', progress: 1, target: 1, unit: 'walk', heldByPct: 88,
  }),
  B({
    id: 'a-yoga1', metric: 'activity_count', pillar: 'heart', name: 'First Mat',
    flavour: 'Turns out breathing is a skill.',
    requirement: 'Complete 1 yoga session',
    howTo: ['Record a session and tag it Yoga. Needs heart rate to verify.'],
    icon: '🧘', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '25 Jan 2026', progress: 1, target: 1, unit: 'session', heldByPct: 41,
  }),
  // ── MEDITATION, HYDRATION, FASTING ────────────────────────────────────
  // Meditation is a real activity: Apple Health and Wear OS both record
  // mindfulness sessions, so it clears the bar in activities.ts that nothing
  // self-reported may score.
  //
  // Hydration and fasting do NOT clear that bar — no watch measures either
  // honestly — so they are `manual`: they exist, they say what they are for,
  // and the app is upfront that it is taking your word for it. Inventing a
  // sensor for them would be worse than admitting the gap.
  B({
    id: 'a-med1', metric: 'activity_count', pillar: 'mind', name: 'First Sit',
    flavour: 'Ten minutes of doing nothing, on purpose.',
    requirement: 'Log 1 mindfulness session',
    howTo: ['Record a session on your watch. Mindful minutes are what verify it.'],
    icon: '🧠', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'session', heldByPct: 27,
  }),
  B({
    id: 'a-med20', metric: 'activity_count', pillar: 'mind', name: 'Quiet Twenty',
    flavour: 'The streak matters more than the sitting.',
    requirement: 'Log 20 mindfulness sessions',
    howTo: ['Five minutes counts. Consistency is the whole practice.'],
    icon: '🧘', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 20, unit: 'sessions', heldByPct: 11,
  }),
  B({
    id: 'a-med100', metric: 'activity_count', pillar: 'mind', name: 'Still Water',
    flavour: 'A hundred days of a few minutes each.',
    requirement: 'Log 100 mindfulness sessions',
    howTo: ['Most days of the year. Short ones count exactly the same.'],
    icon: '🪷', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 100, unit: 'sessions', heldByPct: 3,
  }),
  B({
    id: 'a-hydrate', metric: 'manual', pillar: 'soul', name: 'Well Watered',
    flavour: 'Thirst arrives late. Beat it.',
    requirement: 'Hit your water goal 30 days',
    howTo: ['No watch measures this honestly, so it is on your word — the app is not going to pretend otherwise.'],
    icon: '💧', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 30, unit: 'days', heldByPct: 9,
  }),
  B({
    id: 'a-fast', metric: 'manual', pillar: 'soul', name: 'Clean Window',
    flavour: 'Most of it happens while you sleep.',
    requirement: 'Keep an eating window 20 days',
    howTo: ['A schedule, not a diet. Self-logged — nothing here judges what you eat, only when.'],
    icon: '🕰️', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 20, unit: 'days', heldByPct: 7,
  }),
  B({
    id: 'a-zumba1', metric: 'activity_count', pillar: 'heart', name: 'Two Left Feet',
    flavour: 'Nobody was watching. Probably.',
    requirement: 'Complete 1 dance class',
    howTo: ['Record a session and tag it Zumba or Dance.'],
    icon: '💃', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'class', heldByPct: 33,
  }),
  B({
    id: 'a-strength1', metric: 'activity_count', pillar: 'heart', name: 'First Rep',
    flavour: 'You picked something heavy up and put it down again.',
    requirement: 'Complete 1 strength session',
    howTo: ['Record a session tagged Strength, with heart rate on.'],
    icon: '🏋️', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'session', heldByPct: 38,
  }),
  B({
    id: 'a-swim1', metric: 'activity_count', pillar: 'heart', name: 'First Length',
    flavour: 'No steps, all effort. The watch understands.',
    requirement: 'Complete 1 swim',
    howTo: ['Record a swim on a water-resistant watch.'],
    tip: 'Swimming logs zero steps and still scores — Heart Points follow effort, not stride count.',
    icon: '🏊', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'swim', heldByPct: 29,
  }),
  B({
    id: 'a-cycle1', metric: 'activity_count', pillar: 'heart', name: 'Two Wheels',
    flavour: 'Same city, different speed.',
    requirement: 'Record 1 ride',
    howTo: ['Session tab → Cycle → Start. GPS verifies the distance.'],
    icon: '🚴', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'ride', heldByPct: 35,
  }),
  B({
    id: 'a-5k', metric: 'activity_count', pillar: 'heart', name: 'Five Alive',
    flavour: 'The distance everyone remembers finishing first.',
    requirement: 'Finish a 5K',
    howTo: ['Cover 5km in one recorded session.'],
    icon: '🏃', rarity: 'rookie', scope: 'individual',
    earned: true, earnedOn: '8 Feb 2026', progress: 1, target: 1, unit: 'race', heldByPct: 52,
  }),

  // ═══════════════════════ ACTIVITIES · LADDERS ═══════════════════════

  B({
    id: 'a-yoga10', metric: 'activity_count', pillar: 'heart', name: 'Bendy',
    flavour: 'Ten sessions in and you can reach your toes again.',
    requirement: 'Complete 10 yoga sessions',
    howTo: ['Record ten sessions tagged Yoga.'],
    icon: '🧘', rarity: 'regular', scope: 'individual',
    earned: false, progress: 6, target: 10, unit: 'sessions', heldByPct: 19,
  }),
  B({
    id: 'a-10k', metric: 'activity_count', pillar: 'heart', name: 'Ten K',
    flavour: 'Ten kilometres. Your legs have opinions now.',
    requirement: 'Finish a 10K',
    howTo: ['Cover 10km in one recorded session.'],
    icon: '🏃', rarity: 'regular', scope: 'individual',
    earned: true, earnedOn: '15 Mar 2026', progress: 1, target: 1, unit: 'race', heldByPct: 28,
  }),
  B({
    id: 'a-swim', metric: 'activity_count', pillar: 'heart', name: 'Amphibian',
    flavour: 'Fifteen swims. Chlorine is a personality now.',
    requirement: 'Complete 15 swims',
    howTo: ['Record fifteen swim sessions.'],
    icon: '🏊', rarity: 'regular', scope: 'individual',
    earned: false, progress: 3, target: 15, unit: 'swims', heldByPct: 11,
  }),
  B({
    id: 'a-15k', metric: 'activity_count', pillar: 'heart', name: 'Fifteen',
    flavour: 'The awkward distance nobody brags about. Respect.',
    requirement: 'Finish a 15K',
    howTo: ['Cover 15km in one recorded session.'],
    icon: '🏃', rarity: 'epic', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'race', heldByPct: 12,
  }),
  B({
    id: 'a-yoga50', metric: 'activity_count', pillar: 'heart', name: 'Still Water',
    flavour: 'Fifty sessions. The calm is doing something.',
    requirement: 'Complete 50 yoga sessions',
    howTo: ['Record fifty sessions tagged Yoga.'],
    icon: '🕉️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 6, target: 30, unit: 'sessions', heldByPct: 5,
  }),
  B({
    id: 'a-zumba20', metric: 'activity_count', pillar: 'heart', name: 'Found The Beat',
    flavour: 'Twenty classes. You are now the one at the front.',
    requirement: 'Complete 20 dance classes',
    howTo: ['Record twenty sessions tagged Zumba or Dance.'],
    icon: '🕺', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 12, unit: 'classes', heldByPct: 7,
  }),
  B({
    id: 'a-strength', metric: 'activity_count', pillar: 'heart', name: 'Iron Habit',
    flavour: 'Twice a week, every week. Boring and effective.',
    requirement: 'Complete 24 strength sessions',
    howTo: ['Record 24 strength sessions — roughly twice a week for three months.'],
    icon: '🏋️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 9, target: 24, unit: 'sessions', heldByPct: 8,
  }),
  B({
    id: 'a-half', metric: 'activity_count', pillar: 'heart', name: 'Twenty One',
    flavour: '21.1km. Half the glory, most of the training.',
    requirement: 'Finish a half marathon',
    howTo: ['Cover 21.1km in one recorded session or registered race.'],
    icon: '🎽', rarity: 'epic', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'race', heldByPct: 6,
  }),
  B({
    id: 'a-allround', metric: 'activity_types_month', pillar: 'heart', name: 'All-Rounder',
    flavour: 'Yoga, dance, weights, water, road. Nothing skipped.',
    requirement: 'Log 5 different activity types in one month',
    howTo: ['Record five different activity types inside one calendar month.'],
    icon: '🎯', rarity: 'epic', scope: 'individual',
    earned: false, progress: 3, target: 5, unit: 'types', heldByPct: 4,
  }),
  B({
    id: 'a-marathon', metric: 'activity_count', pillar: 'heart', name: 'Forty Two',
    flavour: 'You found out what is at the end of yourself.',
    requirement: 'Finish a marathon',
    howTo: ['Complete a full 42.2km marathon as a registered event.'],
    tip: 'Register it as an event day so the overreach curve does not trim your points.',
    icon: '🏅', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'race', heldByPct: 2,
  }),
  B({
    id: 'a-tri', metric: 'activity_count', pillar: 'heart', name: 'Three Disciplines',
    flavour: 'Swim, ride, run. In that order, ideally.',
    requirement: 'Finish a triathlon',
    howTo: ['Complete a registered triathlon.'],
    icon: '🏆', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'race', heldByPct: 1,
  }),
  B({
    id: 'a-ironman', metric: 'activity_count', pillar: 'heart', name: 'Ironman',
    flavour: 'There is no flavour text adequate to this.',
    requirement: 'Finish an Ironman',
    howTo: ['Complete a registered full-distance Ironman.'],
    icon: '⚡', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 0, target: 1, unit: 'race', heldByPct: 0.3,
  }),

  // ═══════════════════════ COMMUNITY · ROOKIE ═══════════════════════
  // Can only be earned with other people — this is the recruiting surface.

  B({
    id: 'c-hello', metric: 'community', pillar: 'all', name: 'Hello, Neighbour',
    flavour: 'Four people on your street also wake up at 6am.',
    requirement: 'Join or create a clan',
    howTo: [
      'Open the Clan tab.',
      'Enter a join code, scan a QR, or create your own.',
    ],
    tip: 'Clans are tied to a pincode — you can only join one in your own area.',
    icon: '👋', rarity: 'rookie', scope: 'community',
    earned: true, earnedOn: '16 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 58,
  }),
  B({
    id: 'c-firstclap', metric: 'community', pillar: 'all', name: 'Standing Ovation',
    flavour: 'You cheered somebody on. It mattered more than you think.',
    requirement: 'Give your first kudos',
    howTo: ['Tap the clap on any clanmate\'s day.'],
    icon: '👏', rarity: 'rookie', scope: 'community',
    earned: true, earnedOn: '17 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 52,
  }),
  B({
    id: 'c-firstfriend', metric: 'community', pillar: 'all', name: 'Familiar Face',
    flavour: 'One person who will notice if you stop.',
    requirement: 'Link your first friend',
    howTo: ['Profile → Friends → send or accept a link.'],
    tip: 'Friends are separate from your clan and never ranked against you.',
    icon: '🫂', rarity: 'rookie', scope: 'community',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 47,
  }),
  B({
    id: 'c-plusone', metric: 'community', pillar: 'all', name: 'Plus One',
    flavour: 'You brought somebody. The clan grew because of you.',
    requirement: 'Invite one person who joins',
    howTo: [
      'Clan tab → Share invite.',
      'They join using your code.',
    ],
    icon: '➕', rarity: 'rookie', scope: 'community',
    earned: true, earnedOn: '24 Jan 2026', progress: 1, target: 1, unit: '', heldByPct: 34,
  }),
  B({
    id: 'ca-park1', metric: 'community', pillar: 'heart', name: 'Park Life',
    flavour: 'Turns out walking is better with company.',
    requirement: 'Join 1 clan park walk',
    howTo: ['Check in at a clan park-walk event using the geofenced check-in.'],
    icon: '🌳', rarity: 'rookie', scope: 'community',
    earned: true, earnedOn: '1 Feb 2026', progress: 1, target: 1, unit: 'walk', heldByPct: 44,
  }),

  // ═══════════════════════ COMMUNITY · LADDERS ═══════════════════════

  B({
    id: 'c-together', metric: 'community', pillar: 'heart', name: 'Better Together',
    flavour: 'One session where somebody else was suffering next to you.',
    requirement: 'Complete a co-workout',
    howTo: ['Record a session that overlaps with a clanmate\'s, at the same time.'],
    icon: '🤝', rarity: 'regular', scope: 'community',
    earned: true, earnedOn: '3 Feb 2026', progress: 1, target: 1, unit: '', heldByPct: 26,
  }),
  B({
    id: 'c-rsvp', metric: 'community', pillar: 'all', name: 'On The List',
    flavour: 'You showed up to a thing you said you would show up to.',
    requirement: 'Check in at a clan event',
    howTo: ['Attend a clan event and check in while inside the geofence.'],
    icon: '📋', rarity: 'regular', scope: 'community',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 19,
  }),
  B({
    id: 'c-recruiter', metric: 'community', pillar: 'all', name: 'Recruiter',
    flavour: 'Five people are here because of you.',
    requirement: '5 successful invites',
    howTo: ['Get five people to join using your invite code.'],
    icon: '📣', rarity: 'regular', scope: 'community',
    earned: false, progress: 2, target: 5, unit: 'invites', heldByPct: 14,
  }),
  B({
    id: 'ca-ally', metric: 'community', pillar: 'all', name: 'Good Neighbours',
    flavour: 'Two clans, one park, no turf war.',
    requirement: 'Attend an event open to nearby clans',
    howTo: ['Check in at any event whose audience is set to Nearby.'],
    icon: '🤝', rarity: 'regular', scope: 'community',
    earned: false, progress: 0, target: 1, unit: 'event', heldByPct: 14,
  }),
  B({
    id: 'ca-yogagroup', metric: 'community', pillar: 'heart', name: 'Om Collective',
    flavour: 'A clan that breathes together.',
    requirement: 'Join 10 clan yoga sessions',
    howTo: ['Check in at ten clan yoga events.'],
    icon: '🧘', rarity: 'regular', scope: 'community',
    earned: false, progress: 2, target: 10, unit: 'sessions', heldByPct: 13,
  }),
  B({
    id: 'c-streak7', metric: 'community', pillar: 'all', name: 'Chain Gang',
    flavour: 'Your clan held its streak a full week.',
    requirement: 'Clan streak of 7 days',
    howTo: ['Keep 60% of your clan hitting goal, seven days running.'],
    tip: 'The threshold is 60%, not everyone — one quiet member cannot sink it.',
    icon: '⛓️', rarity: 'rare', scope: 'community',
    earned: true, earnedOn: '20 Feb 2026', progress: 7, target: 7, unit: 'days', heldByPct: 8,
  }),
  B({
    id: 'c-pack', metric: 'community', pillar: 'heart', name: 'Pack Animal',
    flavour: 'Ten sessions with your people. The dog would be proud.',
    requirement: '10 co-workouts',
    howTo: ['Complete ten sessions overlapping with clanmates.'],
    icon: '🐺', rarity: 'rare', scope: 'community',
    earned: false, progress: 6, target: 10, unit: 'sessions', heldByPct: 9,
  }),
  B({
    id: 'c-host', metric: 'community', pillar: 'all', name: 'The Organiser',
    flavour: 'You created the event. Somebody has to.',
    requirement: 'Host or co-host 3 clan events',
    howTo: [
      'Help run three clan events — creating them, or co-hosting one an admin created.',
      'Co-hosting counts because a plain member cannot create events, and a badge',
      'nobody without a role can ever earn is a locked box, not a goal.',
    ],
    icon: '📅', rarity: 'rare', scope: 'community',
    earned: false, progress: 1, target: 3, unit: 'events', heldByPct: 6,
  }),
  B({
    id: 'c-anchor', metric: 'community', pillar: 'all', name: 'The Anchor',
    flavour: 'You hit goal on the days your clan kept its streak.',
    requirement: 'Contribute to 20 clan streak days',
    howTo: ['Hit your own goal on twenty days that your clan also held its streak.'],
    icon: '⚓', rarity: 'rare', scope: 'community',
    earned: true, earnedOn: '2 Aug 2026', progress: 12, target: 12, unit: 'days', heldByPct: 5,
  }),
  B({
    id: 'ca-park25', metric: 'community', pillar: 'heart', name: 'Regular Fixture',
    flavour: 'The others notice when you are not there.',
    requirement: 'Join 25 clan park walks',
    howTo: ['Check in at twenty-five clan park walks.'],
    icon: '🌳', rarity: 'rare', scope: 'community',
    earned: false, progress: 8, target: 12, unit: 'walks', heldByPct: 9,
  }),
  B({
    id: 'ca-sunrise', metric: 'community', pillar: 'heart', name: 'Sunrise Club',
    flavour: 'Cubbon Park at 6am hits different.',
    requirement: 'Join 10 clan events before 7am',
    howTo: ['Check in at ten clan events that start before 7am.'],
    icon: '🌅', rarity: 'rare', scope: 'community',
    earned: false, progress: 4, target: 10, unit: 'events', heldByPct: 6,
  }),
  B({
    id: 'c-fullclan', metric: 'community', pillar: 'all', name: 'Full House Rules',
    flavour: 'Fifty members. That is the cap, and you filled it.',
    requirement: 'Be in a clan that reaches 50',
    howTo: ['Belong to a clan that fills all fifty seats.'],
    tip: 'Fifty is the hard cap — it keeps big clans from winning on size alone.',
    icon: '🔵', rarity: 'rare', scope: 'community',
    earned: false, progress: 38, target: 30, unit: 'members', heldByPct: 4,
  }),
  B({
    id: 'c-streak30', metric: 'community', pillar: 'all', name: 'Unbreakable',
    flavour: 'Thirty days. Your clan became a machine.',
    requirement: 'Clan streak of 30 days',
    howTo: ['Hold the 60% clan streak for thirty consecutive days.'],
    icon: '🛡️', rarity: 'epic', scope: 'community',
    earned: false, progress: 23, target: 30, unit: 'days', heldByPct: 2,
  }),
  B({
    id: 'c-champion', metric: 'community', pillar: 'all', name: 'Clan Champions',
    flavour: 'Your clan finished first. Everyone ate.',
    requirement: 'Win a monthly clan title',
    howTo: ['Top the clan leaderboard at the end of a month.'],
    icon: '🥇', rarity: 'epic', scope: 'community',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 1,
  }),
  B({
    id: 'c-founder', metric: 'community', pillar: 'all', name: 'Founding Member',
    flavour: 'You built a clan that filled every seat.',
    requirement: 'Create a clan that hits 50 members',
    howTo: ['Create a clan and grow it to the fifty-member cap.'],
    icon: '🏗️', rarity: 'epic', scope: 'community',
    earned: false, progress: 22, target: 50, unit: 'members', heldByPct: 1.2,
  }),
  B({
    id: 'ca-relay', metric: 'community', pillar: 'heart', name: 'Relay Team',
    flavour: 'Five of you, one race, matching shirts optional.',
    requirement: '5 clanmates finish the same race',
    howTo: ['Get five clan members to finish the same registered race.'],
    icon: '🏁', rarity: 'epic', scope: 'community',
    earned: false, progress: 2, target: 5, unit: 'members', heldByPct: 3,
  }),
  B({
    id: 'c-marathonday', metric: 'community', pillar: 'heart', name: 'Mass Start',
    flavour: 'Twenty people, one start line, one morning.',
    requirement: '20+ check-ins at one event',
    howTo: ['Host or attend a clan event with twenty or more check-ins.'],
    icon: '🏁', rarity: 'epic', scope: 'community',
    earned: false, progress: 9, target: 20, unit: 'people', heldByPct: 0.9,
  }),
  B({
    id: 'c-streak100', metric: 'community', pillar: 'all', name: 'Dynasty',
    flavour: 'One hundred days. Your clan is now a local institution.',
    requirement: 'Clan streak of 100 days',
    howTo: ['Hold the clan streak for one hundred consecutive days.'],
    icon: '🏛️', rarity: 'mythic', scope: 'community',
    earned: false, progress: 23, target: 100, unit: 'days', heldByPct: 0.2,
  }),
  B({
    id: 'c-citywide', metric: 'community', pillar: 'all', name: 'City Wide',
    flavour: 'Your clan topped the whole city. All four zones.',
    requirement: 'Rank #1 clan in Bengaluru',
    howTo: ['Finish a month as the top clan across every zone.'],
    icon: '🌃', rarity: 'mythic', scope: 'community',
    earned: false, progress: 0, target: 1, unit: '', heldByPct: 0.05,
  }),
  // ═══════════════════ CONSISTENCY & STREAKS ═══════════════════
  // The ladder had holes: streaks jumped 30 → 365 with nothing between, the
  // all-three-pillars run had exactly one rung, and there was no reward at all
  // for cumulative consistency — only for unbroken runs. A ladder built solely
  // on streaks punishes one bad week by resetting to zero, which is the moment
  // it stops working for the people it most needs to keep.
  //
  // `goal_days_total` is the answer to that: it only ever goes up.

  B({
    id: 'k-week5', metric: 'streak_days', pillar: 'heart', name: 'Working Week',
    flavour: 'Five in a row. The weekend is allowed to be a weekend.',
    requirement: '5-day streak',
    howTo: ['Hit your goal five days running.', 'A single rest day bridges the run rather than ending it.'],
    tip: 'Rest days bridge a streak here. Two in a row is what ends it.',
    icon: '📆', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 5, unit: 'days', heldByPct: 62,
  }),
  B({
    id: 'k-ten', metric: 'streak_days', pillar: 'heart', name: 'Ten Straight',
    flavour: 'Double figures. It is a habit now, not a plan.',
    requirement: '10-day streak',
    howTo: ['Keep the run going for ten days.'],
    icon: '🔟', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 10, unit: 'days', heldByPct: 34,
  }),
  B({
    id: 'k-three-weeks', metric: 'streak_days', pillar: 'heart', name: 'Three Weeks',
    flavour: 'The length of time people claim it takes. They are wrong, but still.',
    requirement: '21-day streak',
    howTo: ['Keep the run going for three weeks.'],
    icon: '🗓️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 21, unit: 'days', heldByPct: 11,
  }),
  B({
    id: 'k-sixty', metric: 'streak_days', pillar: 'heart', name: 'Two Months',
    flavour: 'Sixty days. You have stopped thinking about it.',
    requirement: '60-day streak',
    howTo: ['Keep the run going for two months.'],
    icon: '🌗', rarity: 'epic', scope: 'individual',
    earned: false, progress: 0, target: 60, unit: 'days', heldByPct: 3,
  }),
  B({
    id: 'k-hundred', metric: 'streak_days', pillar: 'heart', name: 'Triple Figures',
    flavour: 'One hundred days. Most people never see this screen.',
    requirement: '100-day streak',
    howTo: ['Keep the run going for one hundred days.'],
    icon: '💯', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 0, target: 100, unit: 'days', heldByPct: 0.6,
  }),

  B({
    id: 'k-good10', metric: 'goal_days_total', pillar: 'heart', name: 'Ten Good Days',
    flavour: 'Not in a row. Just ten days you turned up.',
    requirement: '10 days at goal',
    howTo: ['Reach your daily target on ten days, whenever they happen.'],
    tip: 'These never reset. A bad week costs you nothing here.',
    icon: '✅', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 10, unit: 'days', heldByPct: 70,
  }),
  B({
    id: 'k-good40', metric: 'goal_days_total', pillar: 'heart', name: 'Forty Days',
    flavour: 'Forty good days. Scattered how you like.',
    requirement: '40 days at goal',
    howTo: ['Reach your daily target on forty days across the year.'],
    icon: '🎽', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 40, unit: 'days', heldByPct: 41,
  }),
  B({
    id: 'k-good120', metric: 'goal_days_total', pillar: 'heart', name: 'Hundred And Twenty',
    flavour: 'A third of the year, on your terms.',
    requirement: '120 days at goal',
    howTo: ['Reach your daily target on 120 days across the year.'],
    icon: '🏅', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 120, unit: 'days', heldByPct: 14,
  }),
  B({
    id: 'k-good250', metric: 'goal_days_total', pillar: 'heart', name: 'Most Of The Year',
    flavour: 'Two hundred and fifty days. That is a life, not a challenge.',
    requirement: '250 days at goal',
    howTo: ['Reach your daily target on 250 days across the year.'],
    icon: '👑', rarity: 'epic', scope: 'individual',
    earned: false, progress: 0, target: 250, unit: 'days', heldByPct: 2,
  }),

  B({
    id: 'k-triple3', metric: 'all_pillar_streak', pillar: 'all', name: 'Triple Threat',
    flavour: 'Moved, slept, ate. Three days running.',
    requirement: 'All three pillars, 3 days straight',
    howTo: ['Score in Heart, Mind and Soul on the same day, three days in a row.'],
    icon: '🎲', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 3, unit: 'days', heldByPct: 38,
  }),
  B({
    id: 'k-triple14', metric: 'all_pillar_streak', pillar: 'all', name: 'Balanced Fortnight',
    flavour: 'Two weeks where nothing got dropped.',
    requirement: 'All three pillars, 14 days straight',
    howTo: ['Score in all three pillars every day for a fortnight.'],
    icon: '⚖️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 14, unit: 'days', heldByPct: 7,
  }),

  B({
    id: 'k-night3', metric: 'nights_consistent', pillar: 'mind', name: 'Three Nights',
    flavour: 'Three nights to bed at roughly the same hour. A start.',
    requirement: '3 nights consistent bedtime',
    howTo: ['Go to bed within your usual window three nights running.'],
    tip: 'Consistency, never duration. A short night still counts if the hour was right.',
    icon: '🕰️', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 3, unit: 'nights', heldByPct: 64,
  }),
  B({
    id: 'k-night21', metric: 'nights_consistent', pillar: 'mind', name: 'Three Week Clock',
    flavour: 'Your body knows what time it is now.',
    requirement: '21 nights consistent bedtime',
    howTo: ['Keep a steady bedtime for three weeks.'],
    icon: '🌜', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 21, unit: 'nights', heldByPct: 9,
  }),
  B({
    id: 'k-night90', metric: 'nights_consistent', pillar: 'mind', name: 'Season Of Sleep',
    flavour: 'Ninety nights. The rarest kind of discipline.',
    requirement: '90 nights consistent bedtime',
    howTo: ['Keep a steady bedtime for three months.'],
    icon: '🌌', rarity: 'mythic', scope: 'individual',
    earned: false, progress: 0, target: 90, unit: 'nights', heldByPct: 0.4,
  }),

  B({
    id: 'k-table7', metric: 'meal_days_streak', pillar: 'soul', name: 'Week At The Table',
    flavour: 'Seven days of remembering to take the photo.',
    requirement: 'Log a meal 7 days running',
    howTo: ['Photograph at least one meal every day for a week.'],
    icon: '🍲', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 7, unit: 'days', heldByPct: 29,
  }),

  B({
    id: 'k-month12', metric: 'active_days_month', pillar: 'heart', name: 'Dozen Days',
    flavour: 'Twelve active days in a month. Twice a week, near enough.',
    requirement: '12 active days in a month',
    howTo: ['Be active on twelve days inside one calendar month.'],
    icon: '📊', rarity: 'rookie', scope: 'individual',
    earned: false, progress: 0, target: 12, unit: 'days', heldByPct: 58,
  }),
  B({
    id: 'k-month15', metric: 'active_days_month', pillar: 'heart', name: 'Half The Month',
    flavour: 'Half the days. The other half were also fine.',
    requirement: '15 active days in a month',
    howTo: ['Be active on fifteen days inside one calendar month.'],
    icon: '🌓', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 15, unit: 'days', heldByPct: 44,
  }),
  B({
    id: 'k-month22', metric: 'active_days_month', pillar: 'heart', name: 'Three In Four',
    flavour: 'Twenty-two days. Most of a month, without a perfect one.',
    requirement: '22 active days in a month',
    howTo: ['Be active on twenty-two days inside one calendar month.'],
    icon: '📈', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 22, unit: 'days', heldByPct: 12,
  }),

  B({
    id: 'k-rest12', metric: 'rest_days_total', pillar: 'mind', name: 'Recovery Habit',
    flavour: 'Twelve deliberate days off. Training, not slacking.',
    requirement: 'Take 12 logged rest days',
    howTo: ['Log twelve rest days across the year.'],
    tip: 'Rest is the half of training that actually rebuilds you.',
    icon: '🛋️', rarity: 'regular', scope: 'individual',
    earned: false, progress: 0, target: 12, unit: 'days', heldByPct: 31,
  }),
  B({
    id: 'k-rest30', metric: 'rest_days_total', pillar: 'mind', name: 'Knows When To Stop',
    flavour: 'Thirty rest days. Harder than it sounds for some people.',
    requirement: 'Take 30 logged rest days',
    howTo: ['Log thirty rest days across the year.'],
    icon: '🧘‍♂️', rarity: 'rare', scope: 'individual',
    earned: false, progress: 0, target: 30, unit: 'days', heldByPct: 15,
  }),
];

export const RARITY_ORDER: BadgeRarity[] = ['rookie', 'regular', 'rare', 'epic', 'mythic'];

/**
 * Bonus Health Points for earning a badge, by rarity.
 *
 * ── WHY THESE NUMBERS ARE SMALL ───────────────────────────────────────────
 * A perfect day is 100 HP, and Mythic tier takes 90,000 HP in a year. Badge
 * bonuses have to be felt without becoming a second way to climb: if collecting
 * out-earned showing up, the app would be rewarding completionism rather than
 * health, and someone could grind badges instead of moving.
 *
 * So a Rookie badge is worth about a fifth of a good day and a Mythic one about
 * two and a half good days. Clearing the entire 95-badge set is worth 4,180 HP
 * — a real boost, under 5% of the way to Mythic, and only ever ONCE. Badges are
 * recognition that happens to pay, not an income.
 *
 * (Both figures above were stale and flattering: this said the ladder topped
 * out at 24,000 HP, from before the thresholds were re-derived by simulation,
 * and that the full set paid "roughly 2,300" when it pays 4,180. Together they
 * understated badge income as ~10% of a year's climb when it was really ~17%.
 * `TOTAL_BADGE_HP` is computed from the table below — trust it over prose.)
 * ──────────────────────────────────────────────────────────────────────────
 */
export const BADGE_BONUS_HP: Record<BadgeRarity, number> = {
  rookie: 10,
  regular: 20,
  rare: 40,
  epic: 80,
  mythic: 160,
};

export function badgeBonusHp(badge: Badge): number {
  return BADGE_BONUS_HP[badge.rarity];
}

/** Total on the table if every badge were earned — the size of the prize. */
export const TOTAL_BADGE_HP = BADGES.reduce((sum, b) => sum + badgeBonusHp(b), 0);

/** `'14 Jan 2026'` → a sortable number. Unparseable or missing sorts oldest. */
function earnedTime(b: Badge): number {
  if (!b.earnedOn) return 0;
  const t = Date.parse(b.earnedOn);
  return Number.isNaN(t) ? 0 : t;
}

// ══════════════════════ EVALUATING A BADGE ══════════════════════

/**
 * Everything a year of behaviour produces that a badge might measure.
 *
 * One object, so a badge is scored against a single snapshot rather than
 * against whatever the caller happened to have to hand. The simulation builds
 * one from a simulated year; the app builds one from the mock data. Same
 * evaluator, so what the app displays and what the simulation asserts cannot
 * disagree — which is exactly how they drifted before.
 */
export interface YearStats {
  /** Best single day's step count. */
  stepsBestDay: number;
  /** Longest run of consecutive days at goal or logged rest. */
  streakDays: number;
  /**
   * Days at goal across the whole year.
   *
   * The counterpart to `streakDays`: consistency without the fragility. A
   * streak punishes one bad week by resetting to zero, so a ladder built only
   * on streaks stops rewarding someone the moment life interrupts them. This
   * one only ever goes up.
   */
  goalDaysTotal: number;
  /** Most active days inside any one calendar month. */
  activeDaysBestMonth: number;
  kmTotal: number;
  /** Best 7-day distance. */
  kmBestWeek: number;
  mealsTotal: number;
  /** Longest run of consecutive days with a meal logged. */
  mealDaysStreak: number;
  /** Nights inside the longest consistent-bedtime run. */
  nightsConsistent: number;
  restDaysTotal: number;
  /** Longest run of days that scored in all three pillars. */
  allPillarStreak: number;
  /** Completed sessions per activity kind, keyed by the badge's own id prefix. */
  activityCounts: Record<string, number>;
  /** Distinct activity kinds inside any one month. */
  activityTypesBestMonth: number;
  yearHp: number;
}

/**
 * How far along a badge is, given a year.
 *
 * Returns `null` for badges this cannot judge — community ones, which depend on
 * other people, and 'manual' ones, which measure something the app does not
 * track. A null is not a zero: the caller keeps whatever was authored for those
 * rather than silently reporting no progress.
 */
export function badgeProgress(badge: Badge, y: YearStats): number | null {
  switch (badge.metric) {
    case 'steps_best_day':        return y.stepsBestDay;
    case 'streak_days':           return y.streakDays;
    case 'goal_days_total':       return y.goalDaysTotal;
    case 'active_days_month':     return y.activeDaysBestMonth;
    case 'km_total':              return Math.round(y.kmTotal);
    case 'km_week':               return Math.round(y.kmBestWeek);
    case 'meals_total':           return y.mealsTotal;
    case 'meal_days_streak':      return y.mealDaysStreak;
    case 'nights_consistent':     return y.nightsConsistent;
    case 'rest_days_total':       return y.restDaysTotal;
    case 'all_pillar_streak':     return y.allPillarStreak;
    case 'activity_types_month':  return y.activityTypesBestMonth;
    case 'year_hp':               return y.yearHp;
    case 'activity_count':        return y.activityCounts[badge.id] ?? 0;
    // A one-off act is earned as soon as the user has done anything at all —
    // connecting a watch, picking a nickname, logging one meal.
    case 'once':                  return y.activeDaysBestMonth > 0 ? 1 : 0;
    case 'community':
    case 'manual':                return null;
  }
}

/** Badges a year earns, by rarity. Community and manual ones are excluded. */
export function evaluateBadges(y: YearStats): {
  earned: Badge[];
  byRarity: Record<BadgeRarity, { earned: number; judgeable: number }>;
} {
  const byRarity = Object.fromEntries(
    RARITY_ORDER.map((r) => [r, { earned: 0, judgeable: 0 }])
  ) as Record<BadgeRarity, { earned: number; judgeable: number }>;

  const earned: Badge[] = [];
  for (const b of BADGES) {
    const p = badgeProgress(b, y);
    if (p === null) continue;
    byRarity[b.rarity].judgeable += 1;
    if (p >= b.target) {
      byRarity[b.rarity].earned += 1;
      earned.push(b);
    }
  }
  return { earned, byRarity };
}
