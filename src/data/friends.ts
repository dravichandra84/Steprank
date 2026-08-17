/**
 * Friends — the cross-border social layer.
 *
 * ── WHAT THIS IS, AND WHAT IT DELIBERATELY ISN'T ────────────────────────
 *
 * Clans are geographic and scored. Friends are neither. This layer exists for
 * one job: letting people who care about each other see each other's daily
 * Health Points, wherever in the world they are.
 *
 * It has NO score, NO rank, NO roster, NO admin roles and NO prize eligibility.
 * That is not an oversight — it's the line that keeps this from re-becoming
 * Circles, which were deleted for good reason. If a future change adds a
 * leaderboard here, it has recreated the exact problem the one-clan rule
 * solved, and it should be resisted.
 *
 * The division to hold on to:
 *
 *   COMPETING  → needs a bounded, verifiable, local pool. That's the clan.
 *   MONITORING → needs no boundary at all, because nothing is at stake.
 *
 * ── WHY HEALTH POINTS TRAVEL WELL ──────────────────────────────────────
 *
 * Comparing raw steps across countries is meaningless — terrain, climate,
 * commute and age all swamp the signal. Health Points don't have that problem,
 * because a perfect day is 100 points in *every* age band (see ageTargets.ts).
 * Geography never enters the target at all. So a 64-year-old in Toronto at
 * 92 HP and a 28-year-old in Bengaluru at 89 HP genuinely had comparable days.
 * That portability is a free consequence of the age-scaling design, and it's
 * what makes this feature honest rather than decorative.
 *
 * ── WHY TIMEZONES ARE THE WHOLE ENGINEERING PROBLEM ─────────────────────
 *
 * This is the part that looks trivial and isn't. Toronto is ~9.5-10.5 hours
 * behind Bengaluru. If you render a friend's "today" against YOUR clock, then
 * at your dinnertime their day has barely started, their ring is nearly empty,
 * and the app silently tells you your father did nothing today. Every day.
 *
 * So every number here is computed and labelled in the FRIEND'S local time,
 * and each card shows how far through their own day they actually are. A
 * friend on 12 HP at 8am local is doing fine; the same 12 HP at 9pm is not.
 * Without that context the number is worse than no number.
 * ───────────────────────────────────────────────────────────────────────
 */

import { HealthBreakdown } from './points';

/**
 * Small by design. Past roughly this many people it stops being family and
 * becomes an audience, which is a different product with different consent,
 * moderation and safety needs.
 */
export const FRIEND_CAP = 20;

/** Cheers per friend per day. Unlimited nudging is just nagging. */
export const CHEER_DAILY_LIMIT = 3;

/**
 * Link states. Both sides must accept, and either side can revoke at any time
 * with no notification drama and no cooldown — a revocation that's awkward to
 * perform is a safety problem, not a retention feature.
 *
 * There is deliberately no one-way "follow". Asymmetric visibility into
 * someone's daily health data is surveillance with a friendlier name.
 */
export type LinkState = 'linked' | 'invite_sent' | 'invite_received';

/** How the person is described. Cosmetic only — no mechanic reads this. */
export type Kinship = 'family' | 'friend';

export interface FriendLink {
  id: string;
  nickname: string;
  avatar: string;
  state: LinkState;
  kinship: Kinship;
  /** IANA zone, e.g. 'America/Toronto'. The single source of truth for their day. */
  timeZone: string;
  /** Human place label. A city, never a pincode or anything finer. */
  place: string;
  /** Their day so far, in THEIR local day. */
  today: HealthBreakdown;
  /** Their personal target for today — theirs, not yours. */
  targetToday: number;
  currentStreak: number;
  /** Days at or above target this month, and days elapsed in their month. */
  perfectDays: number;
  daysElapsed: number;
  /** Cheers you've already sent them during their current local day. */
  cheersSentToday: number;
}

// ══════════════════════ TIME, IN SOMEBODY ELSE'S ZONE ══════════════════════

/**
 * Wall-clock parts for an instant, in a given IANA zone.
 *
 * Uses Intl, which Hermes ships with full ICU on both platforms. The fallback
 * exists because a bad or unknown zone string must degrade to *something
 * readable* rather than throwing inside a render — a friend card showing your
 * own clock is a small bug, a red screen is a big one.
 */
export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export function zonedParts(timeZone: string, at: Date = new Date()): ZonedParts {
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const got: Record<string, string> = {};
    for (const p of fmt.formatToParts(at)) {
      if (p.type !== 'literal') got[p.type] = p.value;
    }
    return {
      year: Number(got.year),
      month: Number(got.month),
      day: Number(got.day),
      // 'en-GB' hour12:false renders midnight as 24 in some ICU versions.
      hour: Number(got.hour) % 24,
      minute: Number(got.minute),
    };
  } catch {
    return {
      year: at.getFullYear(),
      month: at.getMonth() + 1,
      day: at.getDate(),
      hour: at.getHours(),
      minute: at.getMinutes(),
    };
  }
}

/** 'YYYY-MM-DD' in the given zone. The key a day's points belong to. */
export function localDayKey(timeZone: string, at: Date = new Date()): string {
  const p = zonedParts(timeZone, at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "8:40 AM" in their zone, for the label that stops the card from lying. */
export function localClock(timeZone: string, at: Date = new Date()): string {
  const p = zonedParts(timeZone, at);
  const h12 = p.hour % 12 === 0 ? 12 : p.hour % 12;
  return `${h12}:${String(p.minute).padStart(2, '0')} ${p.hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * Whether their calendar date is ahead of, behind, or the same as yours.
 *
 * Worth surfacing explicitly: "yesterday" in a message from Toronto and
 * "yesterday" in Bengaluru can be two different days, and a shared streak
 * conversation goes wrong quickly without it.
 */
export type DayRelation = 'same' | 'ahead' | 'behind';

export function dayRelation(
  myZone: string,
  theirZone: string,
  at: Date = new Date()
): DayRelation {
  const mine = localDayKey(myZone, at);
  const theirs = localDayKey(theirZone, at);
  if (mine === theirs) return 'same';
  return theirs > mine ? 'ahead' : 'behind';
}

export function dayRelationLabel(rel: DayRelation): string {
  if (rel === 'ahead') return 'already on tomorrow';
  if (rel === 'behind') return 'still on yesterday';
  return 'same day as you';
}

/**
 * How far through their own day they are, 0-1.
 *
 * Anchored at 6am rather than midnight, because nobody is expected to have
 * earned points at 3am and a ring that reads "0% at 5am, you're behind" is a
 * false accusation. Before 6am local this returns 0 — their day hasn't started.
 */
export const DAY_STARTS_AT_HOUR = 6;
export const DAY_ENDS_AT_HOUR = 23;

export function dayProgress(timeZone: string, at: Date = new Date()): number {
  const { hour, minute } = zonedParts(timeZone, at);
  const nowH = hour + minute / 60;
  if (nowH <= DAY_STARTS_AT_HOUR) return 0;
  if (nowH >= DAY_ENDS_AT_HOUR) return 1;
  return (nowH - DAY_STARTS_AT_HOUR) / (DAY_ENDS_AT_HOUR - DAY_STARTS_AT_HOUR);
}

// ══════════════════════ READING A FRIEND'S DAY FAIRLY ══════════════════════

/**
 * Pace, judged against how much of their day has actually happened.
 *
 * This is the whole reason the feature can be trusted. Raw progress-vs-target
 * is only meaningful once you know what time it is where they are, so 'early'
 * is a real and common state, not a polite word for 'behind'.
 */
export type Pace = 'early' | 'ahead' | 'on_track' | 'behind' | 'done';

export interface FriendDay {
  /** 0-1 against their own target. Can exceed 1; callers clamp for rings. */
  progress: number;
  dayProgress: number;
  pace: Pace;
  paceLabel: string;
  clock: string;
  relation: DayRelation;
}

export function readFriendDay(
  link: FriendLink,
  myZone: string,
  at: Date = new Date()
): FriendDay {
  const progress = link.targetToday > 0 ? link.today.total / link.targetToday : 0;
  const elapsed = dayProgress(link.timeZone, at);

  let pace: Pace;
  if (progress >= 1) {
    pace = 'done';
  } else if (elapsed < 0.15) {
    // Their day has barely begun. Saying anything about their total yet would
    // be judging a race by the first ten metres.
    pace = 'early';
  } else if (progress >= elapsed + 0.12) {
    pace = 'ahead';
  } else if (progress >= elapsed - 0.12) {
    pace = 'on_track';
  } else {
    pace = 'behind';
  }

  const PACE_LABEL: Record<Pace, string> = {
    done: 'Full day done',
    early: 'Just getting started',
    ahead: 'Ahead of pace',
    on_track: 'On pace',
    behind: 'Behind pace',
  };

  return {
    progress,
    dayProgress: elapsed,
    pace,
    paceLabel: PACE_LABEL[pace],
    clock: localClock(link.timeZone, at),
    relation: dayRelation(myZone, link.timeZone, at),
  };
}

/**
 * Consistency as a percentage of days elapsed in their own month.
 *
 * The fairest single number to compare two people across ages, countries and
 * clan sizes — and, not incidentally, the behaviour the whole product is trying
 * to build. Uses THEIR days-elapsed, since their month may have rolled over
 * before or after yours.
 */
export function consistencyPct(link: FriendLink): number {
  if (link.daysElapsed <= 0) return 0;
  return Math.round((link.perfectDays / link.daysElapsed) * 100);
}

// ══════════════════════ CHEERS ══════════════════════

export interface CheerCheck {
  allowed: boolean;
  reason?: string;
}

export function canCheer(link: FriendLink): CheerCheck {
  if (link.state !== 'linked') {
    return { allowed: false, reason: 'You can cheer once you\'re both connected.' };
  }
  if (link.cheersSentToday >= CHEER_DAILY_LIMIT) {
    return {
      allowed: false,
      reason: `That's ${CHEER_DAILY_LIMIT} today — they'll see them when they wake up.`,
    };
  }
  return { allowed: true };
}

export interface AddFriendCheck {
  allowed: boolean;
  reason?: string;
}

export function canAddFriend(current: FriendLink[]): AddFriendCheck {
  const active = current.filter((l) => l.state !== 'invite_received').length;
  if (active >= FRIEND_CAP) {
    return {
      allowed: false,
      reason: `${FRIEND_CAP} is the limit. This is meant to be the people you'd actually call.`,
    };
  }
  return { allowed: true };
}

/**
 * Exactly what crosses the wire about you, and nothing else.
 *
 * Written as an explicit type rather than "send the profile" so that adding a
 * field to UserProfile can never silently start sharing it. Notably absent, and
 * required to stay absent: real name, pincode or any location finer than a
 * city, height, weight, BMI, birth date, and raw watch data.
 *
 * Cross-border matters legally too — a friend in the EU brings GDPR, one in
 * India brings the DPDP Act. Sharing only derived scores, under mutual and
 * revocable consent, is what keeps that surface small.
 */
export interface SharedSnapshot {
  nickname: string;
  avatar: string;
  timeZone: string;
  place: string;
  heart: number;
  mind: number;
  soul: number;
  total: number;
  targetToday: number;
  currentStreak: number;
  perfectDays: number;
  daysElapsed: number;
}

export function snapshotFor(link: FriendLink): SharedSnapshot {
  return {
    nickname: link.nickname,
    avatar: link.avatar,
    timeZone: link.timeZone,
    place: link.place,
    heart: link.today.heart,
    mind: link.today.mind,
    soul: link.today.soul,
    total: link.today.total,
    targetToday: link.targetToday,
    currentStreak: link.currentStreak,
    perfectDays: link.perfectDays,
    daysElapsed: link.daysElapsed,
  };
}

/** Linked friends first, then people waiting on you, then invites you sent. */
export function sortLinks(links: FriendLink[]): FriendLink[] {
  const order: Record<LinkState, number> = {
    invite_received: 0,
    linked: 1,
    invite_sent: 2,
  };
  return [...links].sort(
    (a, b) => order[a.state] - order[b.state] || b.today.total - a.today.total
  );
}
