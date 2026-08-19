/**
 * Communities — the only group in StepRank.
 *
 * Circles are gone. One concept, one word, one membership:
 *
 *   ▸ Up to 50 people
 *   ▸ All from ONE pincode
 *   ▸ You belong to exactly one, ever
 *   ▸ It's the only thing that gets ranked
 *
 * Removing circles removed the alliance handshake with it. "Nearby communities
 * can join this event" is a property of the event, not a relationship two
 * groups have to negotiate first — strictly less machinery for the same result.
 *
 * ── Why 50, and why one pincode ────────────────────────────────────────
 *
 * 50 is a size where a member is still a person rather than a row. Above
 * roughly that, group streaks stop feeling shared and a leaderboard of members
 * becomes a wall of strangers. It also makes the pincode rule workable: a
 * single Bengaluru pincode covers a real neighbourhood, so 50 neighbours is a
 * group that can plausibly meet in the same park on a Sunday.
 *
 * A busy pincode simply gets several communities. That's healthier than one
 * 500-person group: more groups means more #1 spots, and more people with a
 * realistic shot at the top of something.
 * ───────────────────────────────────────────────────────────────────────
 */

import { Zone } from '../types';
import { Kinship } from './friends';

/**
 * User-facing name for a community. "Clan" is shorter, warmer, and — the real
 * reason — unambiguous: "community" is a word people also use loosely for the
 * whole userbase, which is exactly the ambiguity that made circles vs
 * communities so confusing. Code keeps `Community` in type names; the UI says
 * Clan, always via this constant so there is one place to change it.
 */
export const CLAN_WORD = 'Clan';

export const COMMUNITY_MEMBER_CAP = 50;

/**
 * Cooling-off on switching community. Without it people hop into whichever
 * community is about to win the month, which is the exact failure the
 * one-community rule prevents.
 */
export const COMMUNITY_SWITCH_COOLDOWN_DAYS = 14;

/** Consecutive days where at least this share of members hit their goal. */
export const COMMUNITY_STREAK_THRESHOLD_PCT = 60;

// ══════════════════════════ ROLES ══════════════════════════

/**
 * Three roles, and no more. Every extra role is a permissions matrix somebody
 * has to hold in their head.
 *
 *   OWNER   — created the community (or had it transferred to them).
 *             Everything an admin can do, plus: promote/demote admins,
 *             transfer ownership, delete the community. Cannot be removed by
 *             anyone. Exactly one per community, always.
 *   ADMIN   — invite, approve requests, remove members, create events, edit
 *             the community profile. Cannot touch other admins or the owner.
 *   MEMBER  — take part. Can leave at any time.
 *
 * Admins deliberately cannot remove other admins. Otherwise two admins can get
 * into a removal war, and whoever taps first wins — a failure mode every group
 * chat app has had to fix the hard way.
 */
export type CommunityRole = 'owner' | 'admin' | 'member';

export const ROLE_META: Record<CommunityRole, { label: string; icon: string; rank: number }> = {
  owner: { label: 'Owner', icon: '👑', rank: 3 },
  admin: { label: 'Admin', icon: '🛡️', rank: 2 },
  member: { label: 'Member', icon: '', rank: 1 },
};

/** Suggested ceiling on admins, so "admin" keeps meaning something. */
export const SUGGESTED_MAX_ADMINS = 5;

export type CommunityAction =
  | 'invite'
  | 'approve_request'
  | 'remove_member'
  | 'promote_to_admin'
  | 'demote_admin'
  | 'create_event'
  | 'edit_community'
  | 'transfer_ownership'
  | 'delete_community';

const PERMISSIONS: Record<CommunityAction, CommunityRole[]> = {
  invite: ['owner', 'admin', 'member'], // anyone can share the join code
  approve_request: ['owner', 'admin'],
  remove_member: ['owner', 'admin'],
  promote_to_admin: ['owner'],
  demote_admin: ['owner'],
  create_event: ['owner', 'admin'],
  edit_community: ['owner', 'admin'],
  transfer_ownership: ['owner'],
  delete_community: ['owner'],
};

export function can(role: CommunityRole, action: CommunityAction): boolean {
  return PERMISSIONS[action].includes(role);
}

// ══════════════════════════ MEMBERS ══════════════════════════

export interface CommunityMember {
  id: string;
  name: string;
  avatar: string;
  role: CommunityRole;
  joinedAt: string;
  monthHp: number;
  /** Split of monthHp, so a member's contribution is explainable not just big. */
  heart: number;
  mind: number;
  soul: number;
  /** Days active this month — shown so removals are an informed decision. */
  activeDays: number;
  /**
   * Last month's total, so improvement is derivable rather than asserted.
   * Without it "who is progressing well" would be a number with no arithmetic
   * behind it, which is the class of mock data this file has spent a long time
   * getting rid of.
   */
  prevMonthHp: number;
  /**
   * How the user describes this person: family, friend, or neither.
   *
   * COSMETIC ONLY, exactly as `Kinship` is on FriendLink. No mechanic reads it:
   * it does not affect ranking, scoring, permissions, or what anyone can see.
   * It exists so a 50-person clan can be sorted into the handful of people you
   * actually know. If a scoring or permission rule ever keys off this, that is
   * the line — the clan is a geographic group, not a social graph.
   */
  kinship?: Kinship;
}

/**
 * Members improving fastest, as HP per day against their own last month.
 *
 * ── ONLY GAINS, AND ONLY THE TOP FEW ──────────────────────────────────────
 * Same rule as the user's own momentum on Profile: a member going backwards is
 * not surfaced. A clan feed that announces who is slipping is a shaming tool,
 * and PRODUCT-NOTES already forbids the aggregate version of that ("Don't add
 * per-member visibility of who did and didn't hit goal each day"). This is the
 * positive half only.
 *
 * Measured per day for the same reason the user's own figure is: the current
 * month is partial, so raw totals would rank the calendar.
 */
export interface ClanHighlight {
  member: CommunityMember;
  /** Percent improvement in HP per day on their own previous month. */
  deltaPct: number;
  /** One line, already phrased for display. */
  note: string;
}

export function clanHighlights(
  members: CommunityMember[],
  daysThisMonth: number,
  daysLastMonth: number,
  limit = 3
): ClanHighlight[] {
  return members
    .map((m) => {
      const now = m.monthHp / Math.max(1, daysThisMonth);
      const prev = m.prevMonthHp / Math.max(1, daysLastMonth);
      const deltaPct = prev > 0 ? Math.round((now / prev - 1) * 100) : 0;
      return { member: m, deltaPct, note: '' };
    })
    .filter((h) => h.deltaPct > 0)
    .sort((a, b) => b.deltaPct - a.deltaPct)
    .slice(0, limit)
    .map((h) => ({
      ...h,
      note:
        h.member.activeDays >= 20
          ? `up ${h.deltaPct}% a day · ${h.member.activeDays} active days`
          : `up ${h.deltaPct}% a day on last month`,
    }));
}

/**
 * MVPs — the top three contributors in a clan, this month.
 *
 * ── WHY THREE, AND WHY EVERY CLAN ─────────────────────────────────────────
 * The same three places every other board uses, awarded inside EVERY clan
 * rather than city-wide. That is the point of it: there is exactly one #1 in
 * Bengaluru, but there are three MVPs in each of the twelve clans, so the
 * badge is reachable for someone who will never appear on a zone board. It is
 * the same reasoning that put a 50-member cap on clans in the first place —
 * more groups means more top spots means more people with a real shot.
 *
 * ── AND WHY IT PAYS NOTHING ───────────────────────────────────────────────
 * MVP is recognition, not currency. It grants no Health Points, no tier
 * progress and no prize eligibility, because a within-clan award that paid out
 * would give small clans a cheaper route to the same reward and turn roster
 * size into a strategy. Money never buys rank here; neither should arithmetic.
 *
 * It resets with the month, like the standings it is drawn from.
 */
export const MVP_PLACES = 3;

export function isMvp(rank: number): boolean {
  return rank >= 1 && rank <= MVP_PLACES;
}

/**
 * Members ranked by contribution to Clan Points, with each one's share.
 *
 * Deliberately shows share-of-total rather than only raw HP: on a cumulative
 * clan score, "I'm 8% of us" is the number that makes a person feel load-
 * bearing, which is the whole point of a group score.
 */
export function rankedMembers(
  members: CommunityMember[]
): (CommunityMember & { rank: number; sharePct: number })[] {
  const total = members.reduce((s, m) => s + m.monthHp, 0) || 1;
  return [...members]
    .sort((a, b) => b.monthHp - a.monthHp)
    .map((m, i) => ({ ...m, rank: i + 1, sharePct: Math.round((m.monthHp / total) * 1000) / 10 }));
}

export interface ActionCheck {
  allowed: boolean;
  reason?: string;
}

/**
 * Whether `actor` may remove `target`.
 *
 * The owner is unremovable, and admins can't remove each other — see the note
 * on roles above. Everything returns a reason, because a greyed-out button
 * with no explanation reads as a bug.
 */
export function canRemoveMember(
  actor: CommunityMember,
  target: CommunityMember
): ActionCheck {
  if (actor.id === target.id) {
    return { allowed: false, reason: 'Use "Leave community" to remove yourself.' };
  }
  if (!can(actor.role, 'remove_member')) {
    return { allowed: false, reason: 'Only admins can remove members.' };
  }
  if (target.role === 'owner') {
    return { allowed: false, reason: 'The owner can\'t be removed. Ownership has to be transferred first.' };
  }
  if (target.role === 'admin' && actor.role !== 'owner') {
    return { allowed: false, reason: 'Only the owner can remove an admin.' };
  }
  return { allowed: true };
}

export function canPromote(actor: CommunityMember, target: CommunityMember): ActionCheck {
  if (!can(actor.role, 'promote_to_admin')) {
    return { allowed: false, reason: 'Only the owner can make someone an admin.' };
  }
  if (target.role !== 'member') {
    return { allowed: false, reason: `${target.name} is already ${target.role === 'owner' ? 'the owner' : 'an admin'}.` };
  }
  return { allowed: true };
}

/**
 * Leaving. The owner has to hand over first, otherwise a community can be left
 * with nobody able to administer it — the state that generates support tickets
 * no small team can answer.
 */
export function canLeave(actor: CommunityMember, memberCount: number): ActionCheck {
  if (actor.role === 'owner' && memberCount > 1) {
    return {
      allowed: false,
      reason: 'Make someone else the owner before you leave, so the community still has one.',
    };
  }
  return { allowed: true };
}

// ══════════════════════════ CREATING & JOINING ══════════════════════════

export interface CommunityMembership {
  communityId: string | null;
  joinedAt: string | null;
}

export interface JoinCheck extends ActionCheck {
  requiresLeaving?: boolean;
  daysRemaining?: number;
}

/**
 * Who can create a community: anyone who isn't already in one.
 *
 * No approval queue, no minimum tier, no invite needed. Gatekeeping creation
 * would strangle the thing the product needs most early on — neighbourhoods
 * with no community yet and nobody to start one. The creator becomes owner.
 *
 * The real constraint is the one-community rule doing double duty: because you
 * can only belong to one, you can only *create* one, so nobody farms a stack
 * of shell communities.
 */
export function canCreateCommunity(state: CommunityMembership): JoinCheck {
  if (state.communityId) {
    return {
      allowed: false,
      reason: 'Leave your current community first — you can only be in one.',
    };
  }
  return { allowed: true };
}

export function canJoinCommunity(
  state: CommunityMembership,
  target: { id: string; pincode: string; memberCount: number; isOpen: boolean },
  userPincode: string,
  now = new Date()
): JoinCheck {
  if (state.communityId === target.id) {
    return { allowed: false, reason: "You're already in this community." };
  }
  if (target.pincode !== userPincode) {
    return {
      allowed: false,
      reason: `This community is for ${target.pincode}. Yours is ${userPincode} — join or start one there instead.`,
    };
  }
  if (target.memberCount >= COMMUNITY_MEMBER_CAP) {
    return { allowed: false, reason: `This community is full (${COMMUNITY_MEMBER_CAP} members).` };
  }

  if (state.communityId) {
    const joined = state.joinedAt ? new Date(state.joinedAt) : null;
    if (joined) {
      const daysIn = Math.floor((now.getTime() - joined.getTime()) / 86400000);
      if (daysIn < COMMUNITY_SWITCH_COOLDOWN_DAYS) {
        const daysRemaining = COMMUNITY_SWITCH_COOLDOWN_DAYS - daysIn;
        return {
          allowed: false,
          reason: `You joined ${daysIn} day${daysIn === 1 ? '' : 's'} ago. You can switch in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`,
          daysRemaining,
        };
      }
    }
    return {
      allowed: true,
      requiresLeaving: true,
      reason: 'This will move you out of your current community.',
    };
  }

  return { allowed: true };
}

// ══════════════════════════ INVITES ══════════════════════════

/**
 * Every community has one permanent join code, shown as a QR and a link.
 *
 * Deliberately NOT a per-invite expiring token. A neighbourhood community's
 * realistic invite path is a printed QR on a noticeboard, a WhatsApp forward,
 * or someone holding up their phone in a park — all of which break the moment
 * codes expire. The pincode rule and the 50-cap already bound the damage a
 * leaked code can do, and an admin can rotate the code if one gets out.
 */
export const JOIN_CODE_LENGTH = 6;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1 — misread when typed

export function generateJoinCode(seed?: number): string {
  let code = '';
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    const idx =
      seed === undefined
        ? Math.floor(Math.random() * CODE_ALPHABET.length)
        : Math.floor(((Math.sin(seed + i) + 1) / 2) * CODE_ALPHABET.length) % CODE_ALPHABET.length;
    code += CODE_ALPHABET[idx];
  }
  return code;
}

/** The deep link a QR encodes. `scheme` is set in app.json. */
export function joinLinkFor(code: string): string {
  return `steprank://join/${code}`;
}

/** Web fallback, for people who scan with a plain camera app and have no app installed. */
export function joinWebLinkFor(code: string): string {
  return `https://steprank.app/join/${code}`;
}

/**
 * The deep link for a single event.
 *
 * Resolved by the `linking` config in navigation/RootNavigator.tsx, which opens
 * the Clan tab on that event. Whether the person who follows it may actually
 * check in is a separate question, answered by `canCheckIn` below — a link is
 * an invitation to look, not an entitlement to score.
 */
export function eventLinkFor(eventId: string): string {
  return `steprank://event/${eventId}`;
}

/**
 * Web fallback for an event.
 *
 * ⚠️ This URL does NOT open the app. Universal links need
 * `ios.associatedDomains` plus an `apple-app-site-association` file served from
 * steprank.app, and the Android equivalent — a deployment task, not an app one,
 * and there is no such domain yet. Until then this is a plain web address that
 * happens to be shaped correctly, and it is shared as readable context beside
 * the real `steprank://` link rather than as the thing people are meant to tap.
 */
export function eventWebLinkFor(eventId: string): string {
  return `https://steprank.app/e/${eventId}`;
}

// ══════════════════════════ THE COMMUNITY ══════════════════════════

export interface Community {
  id: string;
  name: string;
  emoji: string;
  /** Communities are bound to one pincode. Members must match it. */
  pincode: string;
  areaName: string;
  zone: Zone;
  memberCount: number;
  /** Highest member count reached this month — the ranking denominator. */
  peakMemberCountThisMonth: number;
  /** Sum of members' Health Points this month. */
  monthHp: number;
  joinCode: string;
  /** Open = join instantly with the code. Closed = admin approves. */
  isOpen: boolean;
  createdAt: string;
  communityStreak: number;
  hitGoalToday: number;
}

/**
 * Ranking metric: Health Points per member.
 *
 * ── THE EXPLOIT THIS GUARDS AGAINST ────────────────────────────────────
 * Ranking on a raw sum would just rank by size, so it has to be an average.
 * But a naive average creates a nastier problem: an admin can raise it by
 * REMOVING the least active members near month end. That turns a health app
 * into one where the winning move is throwing out your least fit neighbour.
 *
 * The fix is that the denominator is the PEAK roster this month, not the
 * current one. Remove ten people on the 29th and the divisor doesn't move, so
 * purging gains exactly nothing. It resets with the month, alongside the
 * points.
 * ───────────────────────────────────────────────────────────────────────
 */
export function communityScore(c: Pick<Community, 'monthHp' | 'memberCount' | 'peakMemberCountThisMonth'>): number {
  const denominator = Math.max(c.peakMemberCountThisMonth, c.memberCount, 1);
  return Math.round(c.monthHp / denominator);
}

// ══════════════════════════ EVENTS ══════════════════════════

/**
 * Who an event is open to.
 *
 * This replaces the old two-community "alliance" handshake. An alliance was a
 * relationship two groups had to negotiate before either could invite the
 * other; `openTo: 'nearby'` is the same outcome as a single choice by the
 * organiser, with no negotiation, no pending state, and no extra screen.
 */
export type EventAudience = 'community' | 'nearby';

export const AUDIENCE_META: Record<EventAudience, { label: string; detail: string; icon: string }> = {
  community: {
    label: 'Just us',
    detail: 'Only members of this community can check in.',
    icon: '🏘️',
  },
  nearby: {
    label: 'Nearby communities',
    detail: 'Any community in the same zone can join. Everyone keeps their own points.',
    icon: '🤝',
  },
};

/** Only admins and owners create events — see PERMISSIONS. */
export function canCreateEvent(role: CommunityRole): ActionCheck {
  return can(role, 'create_event')
    ? { allowed: true }
    : { allowed: false, reason: 'Ask an admin to set up an event.' };
}

/**
 * Whether a member of `visitor` may check in to an event hosted by `host`.
 *
 * Note what stays separate even for a joint event: everyone earns their own
 * Health Points, into their own community's total. A shared event never merges
 * standings — it just means more people in the park.
 */
export function canCheckIn(
  event: { hostCommunityId: string; hostZone: Zone; openTo: EventAudience },
  visitor: { communityId: string; zone: Zone }
): ActionCheck {
  if (visitor.communityId === event.hostCommunityId) return { allowed: true };
  if (event.openTo === 'community') {
    return { allowed: false, reason: 'This event is for the host community only.' };
  }
  if (visitor.zone !== event.hostZone) {
    return { allowed: false, reason: 'This event is open to communities in its own zone.' };
  }
  return { allowed: true };
}

// ══════════════════════════ JOIN REQUESTS ══════════════════════════

/**
 * Someone asking to join a clan.
 *
 * ── WHY REQUESTS EXIST ALONGSIDE THE JOIN CODE ────────────────────────────
 * A clan already has a code that lets anyone in the pincode join instantly
 * (`isOpen`). That is the right default for a neighbourhood group whose whole
 * premise is that its members are neighbours. But a clan is capped at 50 and
 * bound to one pincode, so the seats are genuinely scarce, and a closed clan
 * needs a way to say "ask first" that is not just a code you decline to share.
 *
 * The moderation rule is the one already in PERMISSIONS: `approve_request` is
 * owner and admin. Nothing new is invented here — an admin who can remove a
 * member can also decide who gets in, and a plain member can do neither.
 */
export interface JoinRequest {
  id: string;
  /** The person asking. */
  name: string;
  avatar: string;
  /** Their pincode, so the reviewer can see it matches before admitting them. */
  pincode: string;
  requestedAt: string;
  /** Health Points this month, so the decision is informed rather than a name. */
  monthHp: number;
  /** Optional note from the requester. Fixed-length, never free-form chat. */
  note?: string;
}

/** Whether this role may accept or decline join requests at all. */
export function canModerateRequests(role: CommunityRole): boolean {
  return can(role, 'approve_request');
}

/**
 * Whether a specific request can be accepted right now.
 *
 * Two things can block it even for an owner, and both are rules that already
 * exist elsewhere in this file: the 50-member cap, and the pincode binding.
 * Checking them here rather than at the tap site is what stops the cap from
 * being enforced in one place and forgotten in another.
 */
export function canAcceptRequest(
  role: CommunityRole,
  request: JoinRequest,
  clanPincode: string,
  memberCount: number
): ActionCheck {
  if (!canModerateRequests(role)) {
    return { allowed: false, reason: 'Only the owner and admins can admit people.' };
  }
  if (request.pincode !== clanPincode) {
    return {
      allowed: false,
      reason: `${request.name} is in ${request.pincode}. Clans are bound to one pincode — they'd need to start one there.`,
    };
  }
  if (memberCount >= COMMUNITY_MEMBER_CAP) {
    return {
      allowed: false,
      reason: `This clan is full at ${COMMUNITY_MEMBER_CAP}. Someone has to leave before anyone else can join.`,
    };
  }
  return { allowed: true };
}

// ══════════════════════════ SEARCH ══════════════════════════

/**
 * Search is deliberately narrow.
 *
 * You can find a CLAN by name, area or pincode, and a PERSON by their public
 * nickname. That is all. There is no browsing of people by score, no "users
 * near you" list, and no way to page through everyone — docs/PRODUCT-NOTES.md
 * treats a searchable directory of health data as a thing to avoid, and the
 * friends layer is unranked precisely so it can't become one.
 *
 * So: a query returns matches, an empty query returns nothing at all. That
 * last part is the important half — an empty search box that lists strangers
 * is a directory, and this isn't one.
 */
export function matchesQuery(haystack: string[], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return haystack.some((h) => h.toLowerCase().includes(q));
}
