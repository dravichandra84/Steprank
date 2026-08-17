/**
 * Subscription — provisioned now, switched off until the pilot proves out.
 *
 * Everything here is wired so that turning monetisation on later is a config
 * change rather than a refactor. Right now `FREE_FOR_EVERYONE` is true and
 * every entitlement check returns true, so the app behaves as fully free.
 *
 * ── THE ONE RULE THAT CANNOT BE BROKEN ─────────────────────────────────
 *   Money must never buy competitive advantage.
 *
 *   No point multipliers. No prize eligibility. No leaderboard boost. No
 *   tier acceleration. No extra communities. Nothing a paying user does
 *   earns them a better rank than a free user doing the same thing.
 * ───────────────────────────────────────────────────────────────────────
 *
 * Two reasons, and the second is the serious one:
 *
 *  1. It would wreck the product. The entire design — age-scaled targets,
 *     the plateau, the improvement board, per-member circle averages — exists
 *     to make the leaderboard a fair read on effort. Selling rank would make
 *     all of that decorative.
 *  2. It is a legal problem. StepRank awards real prizes. A paid entry that
 *     improves your chance of winning a prize starts to look like paying to
 *     enter a competition of chance, which is the exact territory Indian
 *     gambling regulation covers and Karnataka enforces aggressively. Cash
 *     prizes are already blocked pending legal review (see PRODUCT-NOTES.md);
 *     pay-to-win would drag the non-cash prizes into the same question.
 *
 * So Plus sells convenience and depth — history, analysis, export, cosmetics —
 * and never sells standing.
 */

export type PlanKey = 'free' | 'plus';

export interface Plan {
  key: PlanKey;
  name: string;
  /** Annual price in paise (₹1 = 100 paise), so no floating-point money. */
  annualPaise: number;
  priceLabel: string;
  blurb: string;
}

export const PLANS: Record<PlanKey, Plan> = {
  free: {
    key: 'free',
    name: 'StepRank',
    annualPaise: 0,
    priceLabel: 'Free',
    blurb: 'Everything that decides your rank, your tier and your prizes.',
  },
  plus: {
    key: 'plus',
    name: 'StepRank Plus',
    // Deliberately small. This is a habit app competing with free defaults;
    // the goal is to cover costs at scale, not to extract.
    annualPaise: 49900, // ₹499/year — about ₹42 a month
    priceLabel: '₹499/year',
    blurb: 'Deeper history and analysis. Never a competitive advantage.',
  },
};

/**
 * While the pilot is under this many users, everything is free for everyone.
 * The number is a promise to early users, not a guess — they carry the risk of
 * an unproven app and shouldn't also carry a bill.
 */
export const FREE_USER_THRESHOLD = 1000;

/** Master switch. Flip to false only once the threshold is genuinely passed. */
export const FREE_FOR_EVERYONE = true;

/** Mock — replaced by a real count from the backend in Phase 2. */
export const CURRENT_USER_COUNT = 0;

export type Entitlement =
  | 'history_beyond_90_days'
  | 'advanced_trends'
  | 'data_export'
  | 'custom_badge_showcase'
  | 'early_event_access'
  | 'member_kit';

export interface EntitlementMeta {
  key: Entitlement;
  label: string;
  detail: string;
  icon: string;
}

/**
 * Note what is NOT in this list, and never should be: anything touching
 * points, tiers, rank, prizes, or community membership.
 */
export const PLUS_ENTITLEMENTS: EntitlementMeta[] = [
  {
    key: 'history_beyond_90_days',
    label: 'Full history',
    detail: 'Every day you have ever logged, not just the last 90.',
    icon: '📚',
  },
  {
    key: 'advanced_trends',
    label: 'Deeper trends',
    detail: 'Per-pillar trends, week-on-week shifts, and your own seasonality.',
    icon: '📈',
  },
  {
    key: 'data_export',
    label: 'Export your data',
    detail: 'Download everything as a spreadsheet, any time.',
    icon: '📤',
  },
  {
    key: 'custom_badge_showcase',
    label: 'Badge showcase',
    detail: 'Choose which badges sit on your profile, and how they look.',
    icon: '🎖️',
  },
  {
    key: 'early_event_access',
    label: 'Early event sign-up',
    detail: 'See community events a day before they open to everyone.',
    icon: '📅',
  },
  {
    key: 'member_kit',
    label: 'Member kit',
    detail: 'A stainless steel bottle and StepRank kit, posted to you. Included with every subscription — not a prize, not a draw.',
    icon: '🍶',
  },
];

/**
 * Physical goods included in a subscription.
 *
 * IMPORTANT — read the distinction, because it is the whole reason this is
 * structured as an entitlement rather than a reward:
 *
 *   Merch INCLUDED with a subscription  = an ordinary product bundle. Every
 *     subscriber gets it. No ranking, no scarcity, no competition. Legally
 *     this is a magazine sending you a tote bag.
 *
 *   Merch AWARDED to the "top N subscribers" = paying money for a better
 *     chance at a prize. That is a prize competition with a paid entry, which
 *     is the Prize Competitions Act / state lottery territory already blocking
 *     cash prizes in this product, and Karnataka enforces it aggressively.
 *
 * So member kit is delivered on subscribing, to everyone, full stop. If a
 * future idea sounds like "subscribers compete for X", it belongs in a legal
 * review, not in this file.
 *
 * The open prize boards — zone and age-group — are entirely unaffected by
 * whether someone pays. That separation is what keeps the leaderboard an
 * honest read on effort and keeps the existing prize structure clean.
 */
export interface MemberKitItem {
  id: string;
  label: string;
  detail: string;
  emoji: string;
}

export const MEMBER_KIT: MemberKitItem[] = [
  {
    id: 'bottle',
    label: 'Stainless steel bottle',
    detail: 'Insulated, 750ml, StepRank engraved.',
    emoji: '🍶',
  },
  { id: 'tee', label: 'Member tee', detail: 'Breathable, in your tier colour.', emoji: '👕' },
  { id: 'band', label: 'Reflective band', detail: 'For early-morning and after-dark walks.', emoji: '🎗️' },
];

/**
 * Founding members — the first cohort to ever subscribe — get an extra item.
 * Scarcity by JOIN ORDER, not by performance: everyone who subscribes early
 * gets it, nobody competes for it, and no amount of Health Points affects it.
 */
export const FOUNDING_MEMBER_LIMIT = 500;

export interface SubscriptionState {
  plan: PlanKey;
  renewsAt: string | null;
}

export const MY_SUBSCRIPTION: SubscriptionState = { plan: 'free', renewsAt: null };

/** Whether paid plans are being offered at all yet. */
export function monetisationActive(userCount = CURRENT_USER_COUNT): boolean {
  return !FREE_FOR_EVERYONE && userCount >= FREE_USER_THRESHOLD;
}

/**
 * The single gate every Plus feature should call.
 *
 * Returns true for everyone while the app is free, so no call site needs to
 * know whether monetisation has been switched on.
 */
export function hasEntitlement(
  _key: Entitlement,
  state: SubscriptionState = MY_SUBSCRIPTION,
  userCount = CURRENT_USER_COUNT
): boolean {
  if (!monetisationActive(userCount)) return true;
  return state.plan === 'plus';
}

/** Honest status line for the Settings screen. */
export function planStatusLine(
  state: SubscriptionState = MY_SUBSCRIPTION,
  userCount = CURRENT_USER_COUNT
): string {
  if (!monetisationActive(userCount)) {
    return `Free for everyone while StepRank is under ${FREE_USER_THRESHOLD.toLocaleString()} members. Every feature is unlocked.`;
  }
  if (state.plan === 'plus') {
    return state.renewsAt
      ? `Plus — renews ${new Date(state.renewsAt).toLocaleDateString()}`
      : 'Plus';
  }
  return `Free. Plus adds history, analysis and a member kit for ${PLANS.plus.priceLabel} — never rank or prizes.`;
}
