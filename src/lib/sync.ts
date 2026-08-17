import { getCurrentUserId, supabase } from './supabase';
import { getHealthAdapter } from './health';

/**
 * Health sync.
 *
 * Runs on app foreground (free, unthrottled, no background permission) and once
 * a day in the background. It deliberately does NOT try to run at midnight —
 * iOS won't guarantee execution at a chosen time, and phones are off or out of
 * signal anyway. The server closes the day at 00:00 IST from whatever has
 * arrived, and accepts late data until 03:00 IST before locking.
 *
 * Uploads are idempotent: every table upserts on its natural key, so re-syncing
 * the same window is harmless. That matters because retries are common on
 * mobile networks.
 */

const SYNC_WINDOW_DAYS = 7;

export interface SyncResult {
  hoursUploaded: number;
  nightsUploaded: number;
  syncedAt: string;
}

export async function syncHealthData(): Promise<SyncResult> {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Not signed in');

  const health = getHealthAdapter();

  const granted = await health.requestPermissions();
  if (!granted) throw new Error('Health permissions not granted');

  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - SYNC_WINDOW_DAYS);

  // Re-syncing a rolling window rather than only "since last sync" self-heals
  // gaps from failed uploads and late-arriving watch data.
  const [hours, nights] = await Promise.all([
    health.getHourlySteps(from, to),
    health.getSleep(from, to),
  ]);

  const movementRows = hours
    .filter((h) => h.steps > 0)
    .map((h) => ({
      user_id: userId,
      day: h.day,
      hour: h.hour,
      steps: h.steps,
      session_steps: 0,
      active_minutes: h.activeMinutes,
      source: sourceEnum(),
      updated_at: new Date().toISOString(),
    }));

  const sleepRows = nights.map((n) => ({
    user_id: userId,
    day: n.day,
    total_minutes: n.totalMinutes,
    deep_minutes: n.deepMinutes ?? null,
    rem_minutes: n.remMinutes ?? null,
    bedtime: n.bedtime ?? null,
    wake_time: n.wakeTime ?? null,
    source: sourceEnum(),
    updated_at: new Date().toISOString(),
  }));

  if (movementRows.length) {
    const { error } = await supabase
      .from('daily_movement')
      .upsert(movementRows, { onConflict: 'user_id,day,hour' });
    if (error) throw error;
  }

  if (sleepRows.length) {
    const { error } = await supabase
      .from('sleep_nights')
      .upsert(sleepRows, { onConflict: 'user_id,day' });
    if (error) throw error;
  }

  const syncedAt = new Date().toISOString();
  await supabase
    .from('sync_state')
    .upsert(
      { user_id: userId, source: sourceEnum(), last_synced_at: syncedAt, last_error: null },
      { onConflict: 'user_id,source' }
    );

  return {
    hoursUploaded: movementRows.length,
    nightsUploaded: sleepRows.length,
    syncedAt,
  };
}

function sourceEnum(): 'healthkit' | 'health_connect' {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Platform } = require('react-native');
  return Platform.OS === 'ios' ? 'healthkit' : 'health_connect';
}

/**
 * Upload a finished workout session, including both distance measurements so
 * the server can run the agreement check. Verdict is left to the server —
 * the client must never decide whether its own session is verified.
 */
export async function uploadSession(session: {
  type: 'walk' | 'run' | 'cycle';
  startedAt: string;
  endedAt: string;
  durationSec: number;
  steps: number;
  distanceKmSensor?: number;
  distanceKmGps?: number;
  gpsUnavailable?: boolean;
  avgHeartRate?: number;
  maxHeartRate?: number;
  route?: { lat: number; lng: number; t: number }[];
  wasLive?: boolean;
}) {
  const userId = await getCurrentUserId();
  if (!userId) throw new Error('Not signed in');

  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: userId,
      type: session.type,
      started_at: session.startedAt,
      ended_at: session.endedAt,
      duration_sec: session.durationSec,
      steps: session.steps,
      distance_km_sensor: session.distanceKmSensor ?? null,
      distance_km_gps: session.distanceKmGps ?? null,
      gps_unavailable: session.gpsUnavailable ?? false,
      avg_heart_rate: session.avgHeartRate ?? null,
      max_heart_rate: session.maxHeartRate ?? null,
      route: session.route ?? null,
      was_live: session.wasLive ?? false,
      source: sourceEnum(),
      // verdict intentionally omitted — defaults to 'review' and is decided
      // server-side. A client that can mark itself verified is not a control.
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Current month's prize standings for a zone. */
export async function fetchZoneStandings(zone: string) {
  const month = new Date();
  month.setDate(1);
  const { data, error } = await supabase
    .from('zone_monthly_standings')
    .select('*')
    .eq('zone', zone)
    .eq('month', month.toISOString().slice(0, 10))
    .order('zone_rank', { ascending: true })
    .limit(100);

  if (error) throw error;
  return data;
}
