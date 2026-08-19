/**
 * The coach — one gentle, actionable nudge, or nothing at all.
 *
 * ── THE BRIEF ─────────────────────────────────────────────────────────────
 * docs/PRODUCT-NOTES.md, "Ideas not yet committed" #7: *"The app currently
 * treats rest as neutral. It could go further and actively recommend a rest day
 * after a heavy streak — a health app that only ever says 'more' is not a
 * health app."* That sentence is the whole reason this module exists, and it is
 * why `rest` outranks every other nudge below.
 *
 * ── THE VOICE IS ALREADY DECIDED ──────────────────────────────────────────
 * data/weather.ts sets it: *"A streak number at the top nags; a 'good window
 * until 11am' prompt is information the person can act on."* Every string here
 * describes a condition the reader can do something about. None of them
 * exhorts, congratulates reflexively, or grades. If a line would survive being
 * printed on a poster in a gym, it is the wrong line for this file.
 *
 * ── HARD RULES, ALL OF THEM LOAD-BEARING ──────────────────────────────────
 *  1. AT MOST ONE nudge, ever. docs/SPEC.md's "one number per screen" applies
 *     to advice too: a list of five suggestions is a chore, not a coach.
 *  2. SILENCE IS A VALID ANSWER, and the common one. `coachNudge` returns null
 *     whenever nothing is worth saying. `CHEER_DAILY_LIMIT = 3` exists in
 *     friends.ts because "unlimited nudging is just nagging" — the same logic
 *     binds the app when it speaks in its own voice.
 *  3. NEVER GRADE. No "poor", no "behind", no "you missed", no red. A short
 *     night, a rest day, a skipped meal and a quiet afternoon are all normal
 *     states, not failures to be reported back.
 *  4. NEVER SAY "MORE" UNCONDITIONALLY. See rule 1's source: after a heavy
 *     streak the correct advice is to stop.
 *  5. NOTHING ABOUT BODIES. No weight, no BMI, no body category, no calories,
 *     no judgment of food. docs/PRODUCT-NOTES.md treats this as a hard rule
 *     because gamified tracking is the mechanism implicated in disordered
 *     eating — and a coach is exactly the surface that would breach it.
 *  6. NO HEALTH CLAIMS. We measure activity and consistency, not health.
 *     "Most consistent", never "healthiest" — a medical claim the data cannot
 *     support.
 *  7. BEFORE 6AM, SAY NOTHING ABOUT TODAY'S TOTAL. Same anchor as
 *     friends.ts `dayProgress()`, for the same reason recorded there: a ring
 *     that reads "0% at 5am, you're behind" is a false accusation.
 */

import { Weather } from './weather';
import { practiceFor } from './practice';

export type NudgeKind =
  /** A long streak plus a heavy recent load. The one that says stop. */
  | 'rest'
  /** A freeze day is banked and today is running out. Offered, never nagged. */
  | 'streak_save'
  /** Genuinely within reach of a full day. */
  | 'close'
  /** Several near-still hours have stacked up. */
  | 'idle'
  /** Conditions outside are good right now — the weather.ts job, personalised. */
  | 'window'
  /** Heat, rain or a storm. The one weather state that outranks progress talk. */
  | 'conditions'
  /** Conditions bad enough to move the session indoors, or to go early. */
  | 'extreme'
  /** Yesterday was beaten. Only ever said when it was. */
  | 'day_up'
  /** This month is running ahead of last, per day. Also gains only. */
  | 'month_up'
  /** Yoga or breathing — the gentle thing, offered when more of the same isn't it. */
  | 'practice'
  /** Something actually went well. Rare on purpose. */
  | 'celebrate'
  /** Before the day starts. Says nothing about today, because there is no today yet. */
  | 'quiet';

export interface Nudge {
  /**
   * Stable for a given day and kind, so dismissing one keeps it dismissed
   * rather than having it reappear on the next render.
   */
  id: string;
  kind: NudgeKind;
  icon: string;
  /** One sentence. Actionable, never graded. */
  text: string;
  /** Higher wins. Only the winner is ever shown. */
  priority: number;
}

export interface CoachInput {
  /** Local hour, 0-23. */
  hour: number;
  /** Points earned so far today. */
  todayPoints: number;
  /** A full day for this person — 100, whatever their age band. */
  idealPoints: number;
  /** Consecutive days at or above goal. */
  streakDays: number;
  /** Banked freeze days. */
  freezeDaysAvailable: number;
  /** Days in the last 7 that were active (not rest, hit goal). */
  activeDaysLast7: number;
  /** Hours awake today with almost no movement. */
  idleHours: number;
  /**
   * Today's conditions.
   *
   * `advice` and `caution` are read here because the weather sentence used to
   * sit in its own line under the Today header, competing with the coach for
   * the same job. One voice is better than two: the coach now says the weather
   * thing when the weather thing is the most useful thing to say, and stays
   * quiet about it when something else matters more.
   */
  weather: Pick<Weather, 'goodToGo' | 'icon' | 'advice' | 'caution' | 'extreme' | 'tempC'>;
  /** True when today is already logged as a rest day. */
  isRestDay: boolean;
  /**
   * Day of the year, used to rotate the practice prompt.
   *
   * Deterministic rather than random: advice that changes every time the
   * screen re-renders reads as generated, and a user who wants to act on a
   * suggestion should still find it there a minute later.
   */
  dayIndex: number;
  /**
   * Points ahead of yesterday, or null when not ahead.
   *
   * Null rather than a negative on purpose: `dayMomentum()` already applies
   * the gains-only rule, and passing a signed number here would invite a
   * future edit to say something about a bad day. The coach cannot report a
   * downturn it is never told about.
   */
  dayUp: number | null;
  /** Percent a day ahead of last month, or null when not ahead. Same rule. */
  monthUpPct: number | null;
}

/** The 6am anchor from friends.ts. Before this, the day hasn't started. */
export const DAY_STARTS_AT_HOUR = 6;

/**
 * A streak this long, with this many of the last 7 days active, is when the
 * app should suggest stopping rather than continuing.
 *
 * 10 days and 6-of-7 is deliberately not aggressive — it fires for someone
 * genuinely training hard, not for someone with a good fortnight. The point is
 * that the suggestion exists at all, not that it fires often.
 */
export const REST_STREAK_DAYS = 10;
export const REST_ACTIVE_DAYS_LAST_7 = 6;

/** Below this fraction of a full day, "you're close" would be a lie. */
const CLOSE_FRACTION = 0.7;

/** Idle hours worth mentioning. Below this it's just a normal desk day. */
const IDLE_HOURS_WORTH_SAYING = 3;

/**
 * Pick the single nudge worth showing, or null.
 *
 * Ordering is by `priority` and the order is the argument: rest above
 * everything, then keeping a streak the user already earned, then the small
 * actionable stuff, and celebration last because a coach that opens with praise
 * every day stops meaning anything.
 */
export function coachNudge(input: CoachInput): Nudge | null {
  const candidates: Nudge[] = [];
  const remaining = Math.max(0, input.idealPoints - input.todayPoints);

  // ── 1. Rest. Outranks everything, including a nearly-complete day. ───────
  // This is the rule that makes it a coach. If someone has been going for ten
  // days straight and six of the last seven were active, the useful thing to
  // say is not "39 points to go".
  if (
    !input.isRestDay &&
    input.streakDays >= REST_STREAK_DAYS &&
    input.activeDaysLast7 >= REST_ACTIVE_DAYS_LAST_7
  ) {
    candidates.push({
      id: `rest-${input.streakDays}`,
      kind: 'rest',
      icon: '🌙',
      text: `${input.streakDays} days on the trot. A rest day won't break your streak — freeze days cover it, and recovery is where the training lands.`,
      priority: 100,
    });
  }

  // ── 2. Extreme conditions. Above an ordinary caution, because the advice
  //       is different in kind: not "take water" but "not outside, or not now".
  if (input.weather.extreme && input.hour >= DAY_STARTS_AT_HOUR) {
    const early = input.hour < 9;
    candidates.push({
      id: `extreme-${input.weather.tempC}`,
      kind: 'extreme',
      icon: input.weather.goodToGo ? '🥵' : '⛈️',
      text: !input.weather.goodToGo
        ? 'Storms out there. An indoor session is the whole of the advice — yoga or strength work counts exactly the same.'
        : early
        ? `${input.weather.tempC}° already. Go now if you are going: by midday this is an indoor day.`
        : `${input.weather.tempC}° out there. Train indoors today, or wait for the evening — and drink before you start, not after.`,
      priority: 95,
    });
  }

  // ── 3. Conditions worth knowing about: heat, rain, a storm. ─────────────
  // Above every progress nudge, below rest. "Take water" and "indoor session
  // is the better call" are about the person; "12 points to go" is about a
  // number, and a coach that leads with the number in a storm is not a coach.
  // Still silent before 6am, like everything else that describes today.
  if (input.weather.caution && input.hour >= DAY_STARTS_AT_HOUR) {
    // Heat is the one caution with something useful to add: the advice is
    // "take water", and the reason people don't is that thirst arrives late.
    const hydration = input.weather.goodToGo
      ? ` ${practiceFor(input.dayIndex, 'hydration').text}`
      : '';
    candidates.push({
      // Stable across the whole spell, so dismissing it keeps it dismissed
      // rather than returning on the next render.
      id: `conditions-${input.weather.advice}`,
      kind: 'conditions',
      icon: input.weather.icon,
      text: `${input.weather.advice}.${hydration}`,
      priority: 90,
    });
  }

  // ── 3. A banked freeze day, late in the day, with the day incomplete. ────
  // Offered as information, not as a warning. No countdown, no urgency.
  if (
    input.hour >= 20 &&
    remaining > 0 &&
    input.streakDays > 0 &&
    input.freezeDaysAvailable > 0
  ) {
    candidates.push({
      id: `freeze-${input.freezeDaysAvailable}`,
      kind: 'streak_save',
      icon: '❄️',
      text: `You've got ${input.freezeDaysAvailable} freeze ${
        input.freezeDaysAvailable === 1 ? 'day' : 'days'
      } banked. Tonight's a fine night to spend one.`,
      priority: 80,
    });
  }

  // ── 4. Close to a full day. Only when it's true. ─────────────────────────
  if (remaining > 0 && input.todayPoints >= input.idealPoints * CLOSE_FRACTION) {
    candidates.push({
      id: `close-${remaining}`,
      kind: 'close',
      icon: input.weather.goodToGo ? input.weather.icon : '👟',
      text: input.weather.goodToGo
        ? `${remaining} points off a full day, and it's good out there. A short walk would do it.`
        : `${remaining} points off a full day. A short walk indoors would do it.`,
      priority: 60,
    });
  }

  // ── 5. Yoga or breathing.
  //
  // Offered on a rest day, or after a heavy week where the honest advice is
  // not "do more of that". This is the only nudge that suggests an activity
  // the app scores but the watch cannot start on its own, which is why it
  // exists at all: without it, Mind and the gentler half of Heart are things
  // the coach never mentions.
  //
  // It sits BELOW "close to a full day" deliberately. Someone twelve points
  // from a full day wants to hear that, not a suggestion to sit down.
  if (
    input.hour >= DAY_STARTS_AT_HOUR &&
    (input.isRestDay || input.activeDaysLast7 >= 5)
  ) {
    const p = practiceFor(input.dayIndex, input.isRestDay ? 'yoga' : undefined);
    candidates.push({
      id: `practice-${p.id}`,
      kind: 'practice',
      icon: p.icon,
      text: p.text,
      priority: 50,
    });
  }

  // ── 6. Idle hours. The prompt PRODUCT-NOTES asked to keep gentle. ────────
  // Phrased as the shape of the day, not as an accusation about it.
  if (input.idleHours >= IDLE_HOURS_WORTH_SAYING && input.hour < 20) {
    candidates.push({
      id: `idle-${input.idleHours}`,
      kind: 'idle',
      icon: '🪑',
      text: `${input.idleHours} quiet hours so far today. A few minutes on your feet breaks it up nicely.`,
      priority: 40,
    });
  }

  // ── 7. Progress. Both of these are ALREADY gains-only by the time they
  //       arrive — see `dayUp` and `monthUpPct`. The coach has no way to
  //       mention a bad day because it is never handed one.
  //
  //       Below the actionable nudges, above celebration: "you beat yesterday"
  //       is worth hearing, but not instead of "it's 38° out".
  if (input.dayUp !== null && input.hour >= DAY_STARTS_AT_HOUR) {
    candidates.push({
      id: `day-up-${input.dayUp}`,
      kind: 'day_up',
      icon: '📈',
      text: `${input.dayUp} points past yesterday already, and the day isn't done.`,
      priority: 35,
    });
  }

  if (input.monthUpPct !== null && input.hour >= DAY_STARTS_AT_HOUR) {
    candidates.push({
      id: `month-up-${input.monthUpPct}`,
      kind: 'month_up',
      icon: '📅',
      text: `You're running ${input.monthUpPct}% a day ahead of last month. That is the number that decides your tier.`,
      priority: 25,
    });
  }

  // ── 8. A good window. Lowest actionable priority — it is an invitation
  //      rather than something that needs acting on now.
  //
  //      This carries weather.ts's own sentence rather than a second one
  //      written here. There used to be a fixed string in this file AND an
  //      advice line under the Today header, which meant the app said two
  //      different weather things at once, three lines apart.
  if (input.weather.goodToGo && !input.weather.caution && remaining > 0 && input.hour < 18) {
    candidates.push({
      id: `window-${input.weather.advice}`,
      kind: 'window',
      icon: input.weather.icon,
      text: `${input.weather.advice}.`,
      priority: 30,
    });
  }

  // ── 9. Celebrate, only when the day is genuinely done. ───────────────────
  if (remaining === 0) {
    candidates.push({
      id: 'done',
      kind: 'celebrate',
      icon: '✅',
      text: input.streakDays > 1
        ? `Full day done — that's ${input.streakDays} in a row. Anything else today is a bonus.`
        : `Full day done. Anything else today is a bonus.`,
      priority: 20,
    });
  }

  // ── 10. Before the day starts. ───────────────────────────────────────────
  // Every nudge above reasons about progress so far, and at 4am there isn't
  // any — "76 points to go" at that hour is a false accusation, which is the
  // whole reason for the 6am anchor.
  //
  // But returning nothing at all made the coach invisible to anyone who opens
  // the app at night, and a feature nobody ever sees may as well not exist.
  // So the pre-dawn answer is a line that makes no claim about today: it says
  // the day hasn't started, which is true, useful, and impossible to read as
  // criticism. A rest suggestion still outranks it, because that one is about
  // the days behind you rather than the one ahead.
  if (input.hour < DAY_STARTS_AT_HOUR) {
    const rest = candidates.find((n) => n.kind === 'rest');
    if (rest) return rest;
    return {
      id: 'quiet',
      kind: 'quiet',
      icon: '🌙',
      text: `Your day starts at ${DAY_STARTS_AT_HOUR}am. Nothing to chase yet — this is the rest half of it.`,
      priority: 10,
    };
  }

  if (candidates.length === 0) return null;

  // Rule 1: exactly one.
  return candidates.reduce((best, n) => (n.priority > best.priority ? n : best));
}
