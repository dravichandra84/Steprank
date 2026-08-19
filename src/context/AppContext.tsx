import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { UserProfile } from '../types';
import { CURRENT_USER, MOCK_TODAY, SESSIONS, VITALS } from '../data/mockData';
import { DayActivity, recentDays } from '../data/dayLog';
import { sealDay } from '../lib/ledger';
import { secureGet, secureSet, secureRemove } from '../lib/secureStorage';

const STORAGE_KEY = 'steprank.profile.v1';
/** Where the profile used to live, before storage moved to the Keychain/Keystore. */
const LEGACY_PLAINTEXT_KEY = 'steprank.profile.v1';

interface AppContextValue {
  profile: UserProfile | null;
  isLoading: boolean;
  completeOnboarding: (profile: UserProfile) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  /** Overwrites the local profile wholesale — used when restoring from a Google Drive backup. */
  restoreProfile: (profile: UserProfile) => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

/**
 * Bring a stored profile up to the current shape, in place.
 *
 * `nickname` was added after the first builds shipped, so a profile saved
 * before it exists with a `name` and no nickname — and every screen then
 * called that person "Anonymous" on their own device. Onboarding sets both
 * now, but existing installs were never repaired, and reinstalling to fix a
 * display name is not a reasonable thing to ask of anyone.
 *
 * Writes back only when something actually changed, so a healthy profile costs
 * one comparison and no storage write.
 */
async function repair(stored: UserProfile): Promise<UserProfile> {
  const nickname = stored.nickname?.trim() || stored.name?.trim();
  if (!nickname || nickname === stored.nickname) return stored;
  const fixed = { ...stored, nickname };
  await secureSet(STORAGE_KEY, JSON.stringify(fixed));
  return fixed;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await secureGet(STORAGE_KEY);
        if (raw) {
          setProfile(await repair(JSON.parse(raw)));
          return;
        }
        // One-time migration: earlier builds stored the profile as plain
        // JSON in AsyncStorage. Pick it up once, move it into secure
        // storage, then stop touching the old key.
        const legacy = await AsyncStorage.getItem(LEGACY_PLAINTEXT_KEY);
        if (legacy) {
          setProfile(await repair(JSON.parse(legacy)));
          await secureSet(STORAGE_KEY, legacy);
          await AsyncStorage.removeItem(LEGACY_PLAINTEXT_KEY);
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

/**
 * Everything the watch attached to one activity, flattened for the ledger.
 *
 * Workouts are looked up by id because `DayActivity` carries the display line
 * and the SESSION carries the measurements — sealing only the display line
 * would store a sentence rather than data.
 */
function metricsFor(a: DayActivity): Record<string, number> | undefined {
  if (a.kind !== 'workout') return undefined;
  const w = SESSIONS.find((x) => x.id === a.id);
  if (!w) return undefined;
  const m: Record<string, number> = { distanceKm: w.distanceKm, durationSec: w.durationSec };
  if (w.steps > 0) m.steps = w.steps;
  if (w.avgHeartRate) m.avgHeartRate = w.avgHeartRate;
  if (w.maxHeartRate) m.maxHeartRate = w.maxHeartRate;
  if (w.activeKcal) m.activeKcal = w.activeKcal;
  return m;
}

  // ── Seal elapsed days into the ledger ───────────────────────────────────
  // `appendDay` had existed since Phase 1 with ZERO callers, so the ledger was
  // always empty — Google Drive was backing up a zero-entry chain while the
  // Profile and Leaderboard both told the user their "lifetime total is kept
  // forever in your ledger".
  //
  // Sealing is append-only and refuses a date it already holds, so running
  // this on every launch is safe and idempotent. Today is deliberately NOT
  // sealed: the day is still being lived, and a ledger that permits rewrites
  // is not a ledger.
  useEffect(() => {
    if (isLoading || !profile) return;
    (async () => {
      try {
        for (const day of recentDays(30)) {
          if (day.date >= MOCK_TODAY) continue;
          await sealDay(
            day.date,
            { heart: day.heart, soul: day.soul, mind: day.mind, raw: day.heart + day.soul + day.mind, total: day.total },
            // v3 seals what the row SHOWS and what the watch measured, not just
            // the arithmetic — otherwise the ledger cannot redraw the day it
            // claims to keep forever, and the Session screen has to go back to
            // the generator to render last Tuesday.
            day.activities.map((a) => ({
              at: a.at,
              kind: a.kind,
              pillar: a.pillar,
              points: a.points,
              label: a.label,
              detail: a.detail,
              verified: a.verified,
              metrics: metricsFor(a),
            })),
            {
              restingHeartRate: VITALS.restingHeartRate,
              vo2Max: VITALS.vo2Max,
              hrvMs: VITALS.hrvMs,
              cardioRecoveryBpm: VITALS.cardioRecoveryBpm,
              respiratoryRate: VITALS.respiratoryRate,
              source: VITALS.source,
            }
          );
        }
      } catch {
        // A ledger failure must never block the app from opening. It is a
        // record, not a gate.
      }
    })();
  }, [isLoading, profile]);

  const completeOnboarding = async (newProfile: UserProfile) => {
    setProfile(newProfile);
    await secureSet(STORAGE_KEY, JSON.stringify(newProfile));
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next = { ...(prev ?? CURRENT_USER), ...patch };
      secureSet(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const restoreProfile = async (restored: UserProfile) => {
    setProfile(restored);
    await secureSet(STORAGE_KEY, JSON.stringify(restored));
  };

  const resetOnboarding = async () => {
    setProfile(null);
    await secureRemove(STORAGE_KEY);
  };

  const value = useMemo(
    () => ({ profile, isLoading, completeOnboarding, updateProfile, restoreProfile, resetOnboarding }),
    [profile, isLoading]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
