import { Platform } from 'react-native';

/**
 * Health data adapter.
 *
 * One interface, two real implementations behind it:
 *   iOS      → HealthKit          (Apple Watch, iPhone pedometer)
 *   Android  → Health Connect     (Samsung Health, Fitbit, Wear OS, phone)
 *
 * Samsung Galaxy Watch data reaches us through Health Connect — Samsung Health
 * writes into it. No separate Samsung SDK partnership is needed, which matters
 * because that application takes weeks with no guaranteed approval.
 *
 * IMPORTANT — these libraries contain native code and therefore do NOT work in
 * Expo Go. Moving to real health data requires a development build:
 *
 *   npx expo install expo-dev-client
 *   npm install @kingstinct/react-native-healthkit react-native-health-connect
 *   npx expo prebuild
 *   eas build --profile development --platform ios      (and/or android)
 *
 * Until then `USE_MOCK_HEALTH` stays true and the app runs in Expo Go against
 * sample data, so UI work isn't blocked on native setup.
 */

export const USE_MOCK_HEALTH = true;

export interface HourlySteps {
  day: string; // YYYY-MM-DD
  hour: number; // 0-23
  steps: number;
  activeMinutes: number;
}

export interface SleepRecord {
  day: string; // the morning the user woke
  totalMinutes: number;
  deepMinutes?: number;
  remMinutes?: number;
  bedtime?: string; // HH:MM
  wakeTime?: string; // HH:MM
}

export interface HeartRateSample {
  at: string;
  bpm: number;
}

export interface HealthAdapter {
  /** Ask the OS for read access. Must be called before any read. */
  requestPermissions(): Promise<boolean>;
  isAvailable(): Promise<boolean>;
  getHourlySteps(from: Date, to: Date): Promise<HourlySteps[]>;
  getSleep(from: Date, to: Date): Promise<SleepRecord[]>;
  getRestingHeartRate(): Promise<number | undefined>;
  /** Apple calls this "Cardio Fitness"; Samsung/Garmin report VO2 max. */
  getVo2Max(): Promise<number | undefined>;
  sourceName(): string;
}

// ---------------------------------------------------------------------------
// Mock adapter — lets the whole sync pipeline be built and tested in Expo Go.
// ---------------------------------------------------------------------------

const mockAdapter: HealthAdapter = {
  async requestPermissions() {
    return true;
  },
  async isAvailable() {
    return true;
  },
  async getHourlySteps(from, to) {
    const out: HourlySteps[] = [];
    const shape = [
      0, 0, 0, 0, 0, 40, 620, 1180, 410, 760, 190, 140, 120, 680, 160, 90, 110,
      240, 520, 180, 130, 90, 40, 0,
    ];
    const cursor = new Date(from);
    while (cursor <= to) {
      const day = cursor.toISOString().slice(0, 10);
      shape.forEach((steps, hour) => {
        out.push({ day, hour, steps, activeMinutes: Math.min(60, Math.round(steps / 95)) });
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  },
  async getSleep(from, to) {
    const out: SleepRecord[] = [];
    const cursor = new Date(from);
    while (cursor <= to) {
      out.push({
        day: cursor.toISOString().slice(0, 10),
        totalMinutes: 380 + Math.round(Math.random() * 90),
        bedtime: '23:4' + Math.floor(Math.random() * 9),
        wakeTime: '06:3' + Math.floor(Math.random() * 9),
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  },
  async getRestingHeartRate() {
    return 58;
  },
  async getVo2Max() {
    return 42.3;
  },
  sourceName() {
    return Platform.OS === 'ios' ? 'Apple Health (mock)' : 'Health Connect (mock)';
  },
};

// ---------------------------------------------------------------------------
// Adapter selection
// ---------------------------------------------------------------------------

/**
 * Returns the platform adapter. Once the native libraries are installed and
 * USE_MOCK_HEALTH is false, replace the throw below with:
 *
 *   return Platform.OS === 'ios'
 *     ? require('./health.ios').healthKitAdapter
 *     : require('./health.android').healthConnectAdapter;
 *
 * Keeping the real implementations in separate files means the native import
 * never gets evaluated on the wrong platform.
 */
export function getHealthAdapter(): HealthAdapter {
  if (USE_MOCK_HEALTH) return mockAdapter;
  throw new Error(
    'Native health adapters not installed yet. See the setup steps at the top of this file.'
  );
}

/** The permission strings each platform needs. Referenced by app.json. */
export const REQUIRED_PERMISSIONS = {
  ios: [
    'HKQuantityTypeIdentifierStepCount',
    'HKQuantityTypeIdentifierDistanceWalkingRunning',
    'HKQuantityTypeIdentifierHeartRate',
    'HKQuantityTypeIdentifierRestingHeartRate',
    'HKQuantityTypeIdentifierVO2Max',
    'HKCategoryTypeIdentifierSleepAnalysis',
  ],
  android: [
    'android.permission.health.READ_STEPS',
    'android.permission.health.READ_DISTANCE',
    'android.permission.health.READ_HEART_RATE',
    'android.permission.health.READ_RESTING_HEART_RATE',
    'android.permission.health.READ_VO2_MAX',
    'android.permission.health.READ_SLEEP',
  ],
} as const;
