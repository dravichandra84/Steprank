import type { Pillar } from '../types';

/**
 * The three point types, and their total.
 *
 * Naming matters here: "sleep consistency score" is a spreadsheet column,
 * "Mind Points" is something a person will actually say out loud. Each has one
 * universally-readable icon so the app can be understood without reading — a
 * heart, a leaf, a brain, a bolt read the same in any language.
 */

/**
 * The three pillars. Re-exported from `types` rather than re-declared: this
 * file and `Pillar` held byte-identical unions, which meant adding a fourth
 * pillar would have compiled cleanly while silently disagreeing with itself.
 */
export type PointKind = Pillar;

export interface PointMeta {
  key: PointKind;
  name: string;
  short: string;
  icon: string;
  /**
   * No `color` here, deliberately.
   *
   * This used to carry a hardcoded hex per pillar, and ~25 screens read it. It
   * meant the clock-driven palettes never reached any pillar-coloured element:
   * the night green for Soul was still being painted on the DAY palette's white
   * card at about 1.8:1. Pillar colour now comes from `useTheme()`, whose
   * `Palette` is keyed `heart`/`soul`/`mind` to match `PointKind` exactly — so
   * `c[kind]` is the colour, and it follows the clock.
   */
  /** What earns them, in plain language. */
  earnedBy: string;
  weightPct: number;
}

export const POINTS: Record<PointKind, PointMeta> = {
  heart: {
    key: 'heart',
    name: 'Heart Points',
    short: 'HEART',
    icon: '❤️',
    earnedBy: 'Workouts and everyday movement',
    weightPct: 70,
  },
  soul: {
    key: 'soul',
    name: 'Soul Points',
    short: 'SOUL',
    // A salad, not an empty plate. The plate was chosen over a leaf to avoid
    // implying "eat salad", but an outline of cutlery on white simply
    // disappeared — an icon nobody can see makes no point at all.
    //
    // The guarantee that matters is unchanged and lives in the SCORING, not the
    // glyph: Soul Points are additive per photo, with no classification of what
    // is on the plate and no way to score one meal above another. The icon is
    // the pillar's identity; it is not a rubric.
    icon: '🥗',
    earnedBy: 'Meals logged with an in-app photo',
    weightPct: 10,
  },
  mind: {
    key: 'mind',
    name: 'Mind Points',
    short: 'MIND',
    icon: '🧠',
    earnedBy: 'Going to bed at a consistent time',
    weightPct: 20,
  },
};

export const POINT_ORDER: PointKind[] = ['heart', 'mind', 'soul'];

/**
 * The one number. Health Points = Heart + Mind + Soul, and nothing else in the
 * app is a separate currency.
 *
 * There used to be a second currency (XP) that accumulated annually alongside
 * points that reset monthly. Two numbers on screen meant nobody could say what
 * their score actually was. Now there is one number earned, shown two ways:
 *
 *   - This month's total  → competes on the leaderboard, resets on the 1st so
 *                           the board stays winnable for people who join late.
 *   - This year's total   → drives your tier (Rookie/Regular/Rare/Epic/Mythic),
 *                           resets 1 January.
 *   - Lifetime total      → kept forever in the device ledger, only goes up.
 *
 * Same points feed both. Earning is one thing; the reset only ever affects
 * which slice of your history the leaderboard is looking at.
 */
export const HEALTH = {
  name: 'Health Points',
  short: 'HEALTH',
  abbrev: 'HP',
  icon: '⚡',
} as const;

export interface HealthBreakdown {
  heart: number;
  soul: number;
  mind: number;
  total: number;
}

export function health(heart: number, soul: number, mind: number): HealthBreakdown {
  return { heart, soul, mind, total: heart + soul + mind };
}

/**
 * Clan Health Points — the sum of every member's Health Points.
 * Clans are capped at 50 members, so a big clan would always beat a small one
 * on a raw sum. `perMember` is what the leaderboard should rank on; `total` is
 * the headline the clan celebrates.
 */
export interface CommunityHealth {
  total: number;
  memberCount: number;
  perMember: number;
}

export function communityHealth(memberTotals: number[]): CommunityHealth {
  const total = memberTotals.reduce((s, n) => s + n, 0);
  const memberCount = memberTotals.length;
  return {
    total,
    memberCount,
    perMember: memberCount ? Math.round(total / memberCount) : 0,
  };
}
