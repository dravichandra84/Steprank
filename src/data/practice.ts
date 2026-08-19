/**
 * Practice prompts — yoga, breathing and hydration — each carrying a fact.
 *
 * ── WHY THE FACT AND THE PROMPT ARE ONE STRING ────────────────────────────
 * The obvious build is two features: a nudge that says "do some yoga" and a
 * separate trivia card that says something interesting. That is two voices on
 * a screen that docs/SPEC.md limits to one, and the trivia card would be the
 * one nobody reads — a fact with no reason to be there right now is filler.
 *
 * So every prompt below is a suggestion whose second clause is the reason.
 * "Ten minutes counts" is the ask; the fact is why it is worth ten minutes.
 * The coach shows at most one, like everything else it says.
 *
 * ── WHAT THESE MAY AND MAY NOT CLAIM ──────────────────────────────────────
 * coach.ts rule 6 is NO HEALTH CLAIMS: this app measures activity and
 * consistency, not health, and cannot support a medical claim. So these are
 * written as descriptions of the practice rather than promises about the
 * reader's body. "Trains the stabilisers walking never touches" describes what
 * a movement does. "Prevents injury" would be a claim about an outcome we do
 * not measure, and is exactly the sentence not to write.
 *
 * Nothing here mentions weight, body composition or calories — rule 5, and the
 * reason for it is in docs/PRODUCT-NOTES.md.
 */

export type PracticeTopic = 'yoga' | 'breathing' | 'hydration' | 'fasting' | 'strength' | 'walking';

export interface Practice {
  id: string;
  topic: PracticeTopic;
  icon: string;
  /** One sentence: the suggestion, then the reason it is worth doing. */
  text: string;
}

/**
 * Offered when the day has room for something gentle — a rest day, or a heavy
 * week where more of the same is the wrong advice.
 */
export const PRACTICES: Practice[] = [
  {
    id: 'yoga-balance',
    topic: 'yoga',
    icon: '🧘',
    text: 'Ten minutes of yoga counts as a session. Balance poses work the small stabilising muscles that walking in a straight line never asks for.',
  },
  {
    id: 'yoga-hips',
    topic: 'yoga',
    icon: '🧘',
    text: 'A short hip sequence is worth more than it looks after a long sitting day — most of what feels like tight legs is hips that have been folded at 90° for eight hours.',
  },
  {
    id: 'yoga-rest',
    topic: 'yoga',
    icon: '🧘',
    text: 'A rest day is not an empty day. Slow yoga keeps the joints moving through their full range without adding to the load you are recovering from.',
  },
  {
    id: 'breath-count',
    topic: 'breathing',
    icon: '🌬️',
    text: 'Five minutes of slow breathing is a real practice. Lengthening the out-breath past the in-breath is the whole technique — there is nothing else to learn.',
  },
  {
    id: 'breath-consistency',
    topic: 'breathing',
    icon: '🧠',
    text: 'With meditation the streak matters more than the sitting: five minutes most days does more than an hour once a fortnight, which is the same rule this app scores everything else on.',
  },
  {
    id: 'breath-winddown',
    topic: 'breathing',
    icon: '🌙',
    text: 'A few slow breaths before bed is the cheapest way to make a bedtime consistent — and bedtime consistency is exactly what Mind Points are counting.',
  },
  {
    id: 'water-thirst',
    topic: 'hydration',
    icon: '💧',
    text: 'Thirst lags behind need, so by the time you notice it you are already behind. A glass before you go out is easier than catching up afterwards.',
  },
  {
    id: 'water-effort',
    topic: 'hydration',
    icon: '💧',
    text: 'Being even slightly short of water makes the same walk feel harder than it is — the effort you notice is not always the effort you are doing.',
  },
  {
    id: 'water-heat',
    topic: 'hydration',
    icon: '💧',
    text: 'In this heat you lose water long before you feel it. Carry some rather than planning to drink when you get back.',
  },
  {
    id: 'fast-window',
    topic: 'fasting',
    icon: '🕰️',
    text: 'An overnight eating window is the easiest fast there is — finish dinner earlier and most of it happens while you sleep.',
  },
  {
    id: 'fast-consistency',
    topic: 'fasting',
    icon: '🕰️',
    text: 'A regular eating window is a schedule, not a diet. The part that is hard to keep is the timing, which is exactly the thing this app is built to help with.',
  },
  {
    id: 'strength-twice',
    topic: 'strength',
    icon: '🏋️',
    text: 'Two short strength sessions a week is the usual guidance, and bodyweight counts. Walking asks almost nothing of the upper body.',
  },
  {
    id: 'strength-legs',
    topic: 'strength',
    icon: '🏋️',
    text: 'Sit-to-stands off a chair are a strength exercise. Ten of them is a set, and it is the movement that keeps stairs easy for decades.',
  },
  {
    id: 'walk-after-meal',
    topic: 'walking',
    icon: '🚶',
    text: 'A ten-minute walk after a meal is one of the most-studied small habits there is, and it fits in the gap where you would have sat down anyway.',
  },
  {
    id: 'walk-short-often',
    topic: 'walking',
    icon: '🚶',
    text: 'Several short walks beat one long one for how a day actually feels — and they are far easier to fit around work than a single block.',
  },
];

/**
 * Deterministic pick, so the prompt is stable for a whole day rather than
 * changing on every render — a sentence that rewrites itself while you read it
 * is the fastest way to make advice feel generated.
 */
export function practiceFor(dayIndex: number, topic?: PracticeTopic): Practice {
  const pool = topic ? PRACTICES.filter((p) => p.topic === topic) : PRACTICES;
  return pool[Math.abs(dayIndex) % pool.length];
}

/** Day of the year, 0-365. The rotation key. */
export function dayIndexOf(date = new Date()): number {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const now = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((now - start) / 86_400_000);
}
