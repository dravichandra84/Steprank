/**
 * Reactions — a fixed set of emoji you can put on someone's day.
 *
 * ── WHY THERE IS NO FREE TEXT HERE ────────────────────────────────────────
 * docs/SPEC.md cuts the in-app feed by name: *"The in-app feed is cut.
 * Communities already talk on WhatsApp; an in-app feed competes with that and
 * loses, while adding a full moderation obligation."*
 *
 * A fixed emoji set does not re-open that. There is nothing to moderate: the
 * vocabulary is four symbols chosen here, at build time, and a user cannot say
 * anything with them that this file did not already decide was sayable. Free
 * text would be different in kind — user-authored content attached to another
 * person's health data, with no backend and no moderation path — so it is
 * deliberately not built. If someone adds a `TextInput` to this feature later,
 * that is the line, and it needs the moderation answer first.
 *
 * ── WHAT THE SET SAYS ─────────────────────────────────────────────────────
 * All four react to EFFORT: showing up, working, keeping going, finishing.
 * None of them can be read as a comment on a body, an appearance, or a result.
 * docs/PRODUCT-NOTES.md treats that distinction as a health guardrail, not a
 * matter of taste — fitness social surfaces drift toward appearance comparison
 * unless the vocabulary makes it impossible, and a fixed set is the cheapest
 * possible enforcement.
 */

export const REACTIONS = ['👏', '🔥', '💪', '🎉'] as const;
export type ReactionKey = (typeof REACTIONS)[number];

/** What each one means, so the set stays intentional as it gets edited. */
export const REACTION_MEANING: Record<ReactionKey, string> = {
  '👏': 'showed up',
  '🔥': 'on a run of it',
  '💪': 'put the work in',
  '🎉': 'finished the day',
};

/**
 * Reactions per person per day.
 *
 * Same number and same reasoning as `CHEER_DAILY_LIMIT` in friends.ts — the
 * comment there is *"Unlimited nudging is just nagging."* A limit also stops a
 * reaction count from becoming a popularity score, which is the failure mode
 * that turns an unranked friends layer back into a leaderboard.
 */
export const REACTION_DAILY_LIMIT = 3;

/**
 * Same `{ allowed, reason }` shape as `CheerCheck` and `ActionCheck`.
 *
 * `reason` is written to be shown to the user as the button's label when the
 * gate is closed — this codebase says why rather than greying something out in
 * silence, and the strings are warm rather than administrative.
 */
export interface ReactionCheck {
  allowed: boolean;
  reason?: string;
}

export function canReact(sentToday: number, connected = true): ReactionCheck {
  if (!connected) {
    return { allowed: false, reason: 'You can react once you\'re both connected.' };
  }
  if (sentToday >= REACTION_DAILY_LIMIT) {
    return { allowed: false, reason: `That's ${REACTION_DAILY_LIMIT} for today.` };
  }
  return { allowed: true };
}

/** Tally of reactions on one person's day. Local-only in Phase 1. */
export type ReactionTally = Partial<Record<ReactionKey, number>>;

export function addReaction(tally: ReactionTally, key: ReactionKey): ReactionTally {
  return { ...tally, [key]: (tally[key] ?? 0) + 1 };
}

export function totalReactions(tally: ReactionTally): number {
  return Object.values(tally).reduce((s: number, n) => s + (n ?? 0), 0);
}
