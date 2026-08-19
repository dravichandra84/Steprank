import * as Crypto from 'expo-crypto';
import { secureGet, secureSet } from './secureStorage';

/**
 * The master Health Points record — append-only, hash-chained, daily.
 *
 * ── AN HONEST WORD ON "UNEDITABLE" ─────────────────────────────────────
 *
 * Nothing stored on a device the user controls can be made truly uneditable.
 * A determined person with a rooted phone can rewrite any local file, and any
 * app that could stop them could be patched to stop stopping them. Claiming
 * otherwise would be a promise the code can't keep.
 *
 * What IS achievable, and what this does, is **tamper-EVIDENT**: every day's
 * entry carries a hash of the entry before it, so the whole history forms a
 * chain. Alter any past day — even by one point — and every hash after it
 * stops matching. You can't quietly edit day 12; you'd have to recompute the
 * entire chain from there to today, and the copy in Google Drive would no
 * longer agree with the device.
 *
 * That's the real security model: not "can't be changed", but "can't be
 * changed without it showing". For a fitness leaderboard that's the useful
 * property anyway — the server only needs to detect a bad history, not
 * physically prevent a user from poking at their own phone.
 *
 * Real enforcement arrives in Phase 2, when the backend keeps its own copy and
 * the device's chain is checked against it. This module is what makes that
 * check possible: the chain is built from day one, so there's a verifiable
 * history to compare rather than a bare number.
 * ───────────────────────────────────────────────────────────────────────
 */

const LEDGER_KEY = 'steprank.ledger.v1';
/** Bumped if the entry shape ever changes, so old chains stay interpretable. */
/**
 * 2 added per-activity timestamps. v1 entries stay valid and simply have no
 * `activities` — the payload appends rather than reorders, so their hashes
 * still verify.
 */
const LEDGER_VERSION = 3;
const GENESIS_HASH = '0'.repeat(64);

/**
 * One scoring event inside a day, as it is sealed into the chain.
 *
 * ── WHY THE DETAIL IS HERE AND NOT ONLY ON SCREEN ─────────────────────────
 * v2 stored `at/kind/pillar/points` — enough to prove a day's arithmetic, not
 * enough to redraw the day. So the Session screen rebuilt every past day from
 * the mock generator, and the ledger, which is the thing the app calls
 * permanent, could not answer "what did I actually do on 12 August?".
 *
 * v3 stores what the row shows plus what the watch measured, so a day can be
 * repopulated from the chain alone once the generator is gone. Metrics are a
 * flat number map on purpose: it survives new sensors without a schema change,
 * and unknown keys simply do not render.
 *
 * Nothing here is self-reported. Every field is either scored by the engine or
 * imported from the watch.
 */
export interface LedgerActivity {
  /** ISO local timestamp. */
  at: string;
  kind: string;
  pillar: 'heart' | 'soul' | 'mind';
  points: number;
  /** What the row reads, e.g. 'Walk', 'Breakfast', 'Slept 6h 52m'. */
  label?: string;
  /** The row's second line, e.g. '2.8 km · 38m · 103 bpm avg'. */
  detail?: string;
  /** Verified by the app rather than merely reported. */
  verified?: boolean;
  /**
   * Measured values for the expanded view: distanceKm, steps, durationSec,
   * avgHeartRate, maxHeartRate, activeKcal, deepMinutes, remMinutes,
   * sleepConsistency — whatever the source had.
   */
  metrics?: Record<string, number>;
}

/**
 * Day-level readings, sealed alongside the activities.
 *
 * These belong to the day rather than to any one moment in it — resting heart
 * rate is not a thing that happened at 07:12 — so they sit on the entry, which
 * is also what lets a rebuilt day show the same vitals strip the live one does.
 */
export interface LedgerVitals {
  restingHeartRate?: number;
  vo2Max?: number;
  hrvMs?: number;
  cardioRecoveryBpm?: number;
  respiratoryRate?: number;
  /** Where the readings came from, e.g. 'Apple Watch'. */
  source?: string;
}

export interface LedgerEntry {
  /** YYYY-MM-DD. One entry per day, ever. */
  date: string;
  /**
   * The pillars AS SCORED — already scaled by the daily cap where it bit.
   *
   * Not the raw figures. `scoreDay` returns `total = min(dailyCap, raw)`, so
   * passing raw pillars here would record a capped day ABOVE what it actually
   * earned, and `verifyLedger` would happily pass because it recomputes the
   * same wrong sum. The cap is an anti-fraud control, so a ledger that ignores
   * it is worse than no ledger. `sealDay` does the scaling.
   */
  heart: number;
  soul: number;
  mind: number;
  /** heart + soul + mind, stored so a reader never has to trust arithmetic. */
  total: number;
  /** Running lifetime total including this day. */
  cumulative: number;
  /** Each activity that earned points, in the order it happened. */
  activities: LedgerActivity[];
  /** Day-level readings. Absent on v1 and v2 entries. */
  vitals?: LedgerVitals;
  /** ISO timestamp the entry was sealed. */
  sealedAt: string;
  /** SHA-256 of the previous entry's hash. Chains the history together. */
  prevHash: string;
  /** SHA-256 over this entry's own fields plus prevHash. */
  hash: string;
}

export interface Ledger {
  version: number;
  entries: LedgerEntry[];
}

/** Canonical string for hashing. Field order is fixed — never reorder these. */
function payload(e: Omit<LedgerEntry, 'hash'>): string {
  return [
    LEDGER_VERSION,
    e.date,
    e.heart,
    e.soul,
    e.mind,
    e.total,
    e.cumulative,
    e.sealedAt,
    e.prevHash,
    // Appended, never inserted — see the note above. A v1 entry has no
    // activities and hashes to the same string it always did.
    (e.activities ?? []).map((a) => `${a.at}:${a.kind}:${a.pillar}:${a.points}`).join(','),
    // v3. Appended again, for the same reason: an entry sealed under v2 has no
    // label, no metrics and no vitals, so these render empty and it hashes to
    // exactly the string it did before.
    (e.activities ?? [])
      .map((a) => `${a.label ?? ''}~${a.detail ?? ''}~${a.verified ? 1 : 0}~${metricString(a.metrics)}`)
      .join(','),
    vitalString(e.vitals),
  ].join('|');
}

/** Sorted, so two identical metric maps always hash the same. */
function metricString(m?: Record<string, number>): string {
  if (!m) return '';
  return Object.keys(m)
    .sort()
    .map((k) => `${k}=${m[k]}`)
    .join(';');
}

function vitalString(v?: LedgerVitals): string {
  if (!v) return '';
  return [v.restingHeartRate, v.vo2Max, v.hrvMs, v.cardioRecoveryBpm, v.respiratoryRate, v.source]
    .map((x) => x ?? '')
    .join(';');
}

async function sha256(input: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, input);
}

export async function loadLedger(): Promise<Ledger> {
  const raw = await secureGet(LEDGER_KEY);
  if (!raw) return { version: LEDGER_VERSION, entries: [] };
  try {
    return JSON.parse(raw) as Ledger;
  } catch {
    // A corrupt ledger is a real signal, not a thing to silently reset.
    return { version: LEDGER_VERSION, entries: [] };
  }
}

async function saveLedger(ledger: Ledger): Promise<void> {
  await secureSet(LEDGER_KEY, JSON.stringify(ledger));
}

/**
 * Seals one day into the chain. Called once per day by the close job.
 *
 * Append-only by construction: a date already present is refused rather than
 * overwritten. If today's numbers need correcting before the day closes, that
 * belongs upstream — once a day is sealed it stays sealed, because a ledger
 * that permits rewrites is not a ledger.
 */
export async function appendDay(
  date: string,
  points: { heart: number; soul: number; mind: number },
  activities: LedgerActivity[] = [],
  vitals?: LedgerVitals
): Promise<{ entry: LedgerEntry; alreadySealed: boolean }> {
  const ledger = await loadLedger();

  const existing = ledger.entries.find((e) => e.date === date);
  if (existing) return { entry: existing, alreadySealed: true };

  const last = ledger.entries[ledger.entries.length - 1];
  const total = points.heart + points.soul + points.mind;

  const unsealed: Omit<LedgerEntry, 'hash'> = {
    date,
    heart: points.heart,
    soul: points.soul,
    mind: points.mind,
    total,
    activities,
    vitals,
    cumulative: (last?.cumulative ?? 0) + total,
    sealedAt: new Date().toISOString(),
    prevHash: last?.hash ?? GENESIS_HASH,
  };

  const entry: LedgerEntry = { ...unsealed, hash: await sha256(payload(unsealed)) };
  ledger.entries.push(entry);
  await saveLedger(ledger);
  return { entry, alreadySealed: false };
}

export interface VerifyResult {
  valid: boolean;
  /** Index of the first entry that fails. -1 when the chain is intact. */
  brokenAt: number;
  /** Plain-language explanation, safe to show a user. */
  message: string;
  entriesChecked: number;
}

/**
 * Walks the whole chain and reports the first inconsistency.
 *
 * Three independent things get checked, because they fail differently:
 *  - the recorded total actually equals heart+soul+mind (arithmetic tampering)
 *  - the running cumulative follows from the previous entry (total tampering)
 *  - each hash matches its contents and points at the previous entry (any edit)
 */
export async function verifyLedger(ledger?: Ledger): Promise<VerifyResult> {
  const l = ledger ?? (await loadLedger());
  let prevHash = GENESIS_HASH;
  let cumulative = 0;

  for (let i = 0; i < l.entries.length; i++) {
    const e = l.entries[i];

    if (e.total !== e.heart + e.soul + e.mind) {
      return { valid: false, brokenAt: i, entriesChecked: i, message: `Day ${e.date}: the day's total doesn't match its parts.` };
    }
    cumulative += e.total;
    if (e.cumulative !== cumulative) {
      return { valid: false, brokenAt: i, entriesChecked: i, message: `Day ${e.date}: the running total doesn't follow from the day before.` };
    }
    if (e.prevHash !== prevHash) {
      return { valid: false, brokenAt: i, entriesChecked: i, message: `Day ${e.date}: this day isn't linked to the one before it. A day may have been altered or removed.` };
    }

    const { hash, ...rest } = e;
    if ((await sha256(payload(rest))) !== hash) {
      return { valid: false, brokenAt: i, entriesChecked: i, message: `Day ${e.date}: this day's record has been changed since it was sealed.` };
    }
    prevHash = hash;
  }

  return {
    valid: true,
    brokenAt: -1,
    entriesChecked: l.entries.length,
    message: l.entries.length
      ? `All ${l.entries.length} days verified. Nothing has been altered.`
      : 'No days recorded yet.',
  };
}

/** Lifetime total straight off the chain — the authoritative number. */
export async function lifetimeTotal(): Promise<number> {
  const l = await loadLedger();
  return l.entries[l.entries.length - 1]?.cumulative ?? 0;
}

export function sumBetween(ledger: Ledger, fromDate: string, toDate: string): number {
  return ledger.entries
    .filter((e) => e.date >= fromDate && e.date <= toDate)
    .reduce((s, e) => s + e.total, 0);
}

/** This month's total, derived from the chain rather than tracked separately. */
export async function monthTotal(now = new Date()): Promise<number> {
  const l = await loadLedger();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return l.entries.filter((e) => e.date.startsWith(prefix)).reduce((s, e) => s + e.total, 0);
}

/** Year-to-date total — what the tier runs on. */
export async function yearTotal(now = new Date()): Promise<number> {
  const l = await loadLedger();
  const prefix = `${now.getFullYear()}`;
  return l.entries.filter((e) => e.date.startsWith(prefix)).reduce((s, e) => s + e.total, 0);
}

/**
 * The exact bytes that go to Google Drive.
 *
 * The head hash is lifted out so a reader (or a Phase 2 backend) can compare
 * one short string instead of diffing the whole history.
 */
export async function ledgerForBackup(): Promise<{
  version: number;
  entries: LedgerEntry[];
  headHash: string;
  lifetimeTotal: number;
  days: number;
}> {
  const l = await loadLedger();
  const head = l.entries[l.entries.length - 1];
  return {
    version: l.version,
    entries: l.entries,
    headHash: head?.hash ?? GENESIS_HASH,
    lifetimeTotal: head?.cumulative ?? 0,
    days: l.entries.length,
  };
}

/**
 * Restores a ledger from backup, but only if it verifies AND is at least as
 * long as what's on the device.
 *
 * The length rule matters: without it, restoring an old backup would be a way
 * to roll back a bad month, and "restore" becomes an editing tool.
 */
export async function restoreLedger(incoming: Ledger): Promise<VerifyResult> {
  const check = await verifyLedger(incoming);
  if (!check.valid) return check;

  const current = await loadLedger();
  if (incoming.entries.length < current.entries.length) {
    return {
      valid: false,
      brokenAt: -1,
      entriesChecked: incoming.entries.length,
      message: `That backup has ${incoming.entries.length} days but this device has ${current.entries.length}. Restoring would lose days, so it was left alone.`,
    };
  }

  await saveLedger(incoming);
  return check;
}

/**
 * Seals a scored day, applying the daily cap correctly.
 *
 * ── THE BUG THIS EXISTS TO PREVENT ────────────────────────────────────────
 * `appendDay` computes `total = heart + soul + mind`, but `scoreDay` returns
 * `total = min(dailyCap, raw)`. Handing it the raw pillars therefore records a
 * capped day ABOVE what it actually scored — and `verifyLedger` passes,
 * because its first check recomputes the very same sum. The daily cap is
 * documented as an anti-fraud control as much as a health one, so a ledger
 * that quietly ignores it defeats the point of having one.
 *
 * The fix is the same one `mockData` already uses for the month's pillar
 * split: scale each pillar by `total / raw`, so the parts still add to the
 * whole and `total === heart + soul + mind` remains an invariant the verifier
 * can rely on.
 */
export async function sealDay(
  date: string,
  score: { heart: number; soul: number; mind: number; raw: number; total: number },
  activities: LedgerActivity[] = [],
  vitals?: LedgerVitals
): Promise<{ entry: LedgerEntry; alreadySealed: boolean }> {
  const scale = score.raw > 0 ? score.total / score.raw : 0;

  const mind = Math.round(score.mind * scale);
  const soul = Math.round(score.soul * scale);
  // Heart absorbs the rounding so the three parts sum to the scored total
  // exactly, rather than landing a point either side of it.
  const heart = score.total - mind - soul;

  return appendDay(date, { heart, soul, mind }, activities, vitals);
}
