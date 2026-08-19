import { useState, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Card, ScreenContainer } from '../components/ui';
import { NoRoutePlaceholder, RoutePreview } from '../components/RoutePreview';
import { MealCard } from '../components/MealCard';
import { Collapsible } from '../components/Collapsible';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import {
  MEALS,
  MEAL_DAILY_CAP,
  MEAL_POINTS,
  MEAL_TOTALS,
  MOCK_TODAY,
  SLEEP,
  fmtSleep,
  SESSIONS,
  WATCH_SYNC,
  VITALS,
} from '../data/mockData';
import { DistanceCheck, FitnessVitals, SessionType, WorkoutSession } from '../types';
import { DayActivity, DayEntry, recentDays } from '../data/dayLog';
import { Fill } from '../components/Fill';
import { NAP_DAILY_CAP, NAP_POINTS } from '../data/scoring';
import { POINTS } from '../data/points';

const TYPE_META: Record<SessionType, { label: string; icon: string }> = {
  walk: { label: 'Walk', icon: '🚶' },
  run: { label: 'Run', icon: '🏃' },
  cycle: { label: 'Cycle', icon: '🚴' },
};


/** Colour follows the clock; layout and type stay static. */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

function fmtDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/**
 * Session — what the watch recorded, for today.
 *
 * ── WHY THERE IS NO "START A SESSION" BUTTON ──────────────────────────────
 * There used to be one, with a live timer, a type picker, an activity picker
 * and a co-workout buddy list. It assumed the user opens this app before
 * exercising, which is not how a watch-backed product works: people put on a
 * watch and go. Anything that only counts when you remember to press start
 * punishes the forgetful and, worse, makes the honest data second-class.
 *
 * Everything on this screen is IMPORTED. That single fact drives the layout:
 *
 *   · a Sync now control at the top, because a screen made entirely of pulled
 *     data needs an obvious way to go and pull it again, and needs to say how
 *     old what you're looking at is — a stale reading looks exactly like a
 *     fresh one otherwise;
 *   · today first, history second;
 *   · pillar order Heart → Soul → Mind, matching POINT_ORDER and Today.
 *
 * The one thing the user still does by hand is the meal photo, because a
 * camera is the only sensor here a watch doesn't have. It lives in the Soul
 * section, where the points it earns are.
 */
export default function SessionScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const cardWidth = width - spacing.lg * 2;

  const days = useMemo(() => recentDays(14), []);

  // Phase 1 fakes the pull. The button is real, the HealthKit read is not —
  // see SPEC.md's phase breakdown before wiring one in.
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState(WATCH_SYNC.lastSyncedAt);
  const syncNow = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncedAt(new Date().toISOString().slice(0, 19));
      setSyncing(false);
    }, 900);
  };

  const todayWorkouts = useMemo(
    () => SESSIONS.filter((s) => s.startedAt.startsWith(MOCK_TODAY)),
    []
  );
  const todayMeals = useMemo(() => MEALS.filter((m) => m.loggedAt.startsWith(MOCK_TODAY)), []);
  const mealsLeft = Math.max(0, MEAL_DAILY_CAP - MEAL_TOTALS.todayCount);

  const workoutSecs = todayWorkouts.reduce((t, w) => t + w.durationSec, 0);
  const workoutKm = todayWorkouts.reduce((t, w) => t + w.distanceKm, 0);
  const peakToday = todayWorkouts.reduce((m, w) => Math.max(m, w.maxHeartRate ?? 0), 0);

  return (
    <ScreenContainer>
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Today</Text>
          <Text style={styles.syncLine}>
            {WATCH_SYNC.source} · synced {fmtClock(syncedAt)}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.syncBtn, syncing && styles.syncBtnBusy]}
          onPress={syncNow}
          disabled={syncing}
          activeOpacity={0.8}
        >
          <Text style={styles.syncBtnText}>{syncing ? 'Syncing…' : '↻ Sync now'}</Text>
        </TouchableOpacity>
      </View>

      {/* ── HEART ────────────────────────────────────────────────────────
          Every movement metric the watch hands over, workout-level first and
          then the day-level readings. Nothing here is typed by the user. */}
      <View style={styles.pillarHead}>
        <Text style={styles.pillarIcon}>{POINTS.heart.icon}</Text>
        <Text style={[styles.pillarName, { color: c.heart }]}>{POINTS.heart.short}</Text>
        <Text style={styles.pillarSub}>
          {todayWorkouts.length} workout{todayWorkouts.length === 1 ? '' : 's'} ·{' '}
          {fmtDuration(workoutSecs)} · {workoutKm.toFixed(1)} km
        </Text>
      </View>

      {todayWorkouts.length === 0 ? (
        <Card>
          <Text style={styles.emptyDay}>
            Nothing from the watch yet today. Everyday walking still counts toward Heart
            Points — a workout is just the part it recorded separately.
          </Text>
        </Card>
      ) : (
        todayWorkouts.map((w) => <WorkoutCard key={w.id} session={w} cardWidth={cardWidth} />)
      )}

      <View style={styles.vitalGrid}>
        <Vital label="Resting HR" value={VITALS.restingHeartRate} unit="bpm" tint={c.heart} />
        <Vital label="Peak today" value={peakToday || undefined} unit="bpm" tint={c.heart} />
        <Vital label="VO₂ max" value={VITALS.vo2Max} unit="ml/kg/min" tint={c.heart} />
        <Vital label="HRV" value={VITALS.hrvMs} unit="ms" tint={c.heart} />
        <Vital label="Recovery" value={VITALS.cardioRecoveryBpm} unit="bpm in 1 min" tint={c.heart} />
        <Vital label="Respiratory" value={VITALS.respiratoryRate} unit="breaths/min" tint={c.heart} />
      </View>
      <Text style={styles.vitalsFooter}>
        From {VITALS.source}. VO₂ max last updated {fmtDate(VITALS.vo2MaxUpdatedAt ?? '')} — it
        moves slowly, so it is a trend rather than a daily number.
      </Text>

      {/* ── SOUL ─────────────────────────────────────────────────────────
          The one place the app asks for something a watch cannot give it. */}
      <View style={styles.pillarHead}>
        <Text style={styles.pillarIcon}>{POINTS.soul.icon}</Text>
        <Text style={[styles.pillarName, { color: c.soul }]}>{POINTS.soul.short}</Text>
        <Text style={styles.pillarSub}>
          {MEAL_TOTALS.todayCount}/{MEAL_DAILY_CAP} logged · {MEAL_POINTS} HP each
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.snapTile, mealsLeft === 0 && styles.snapTileSpent]}
        activeOpacity={0.85}
        disabled={mealsLeft === 0}
      >
        <Text style={styles.snapIcon}>📷</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.snapLabel}>{mealsLeft > 0 ? 'Snap a meal' : "That's today's meals"}</Text>
          <Text style={styles.snapSub}>
            {mealsLeft > 0
              ? `${mealsLeft} of ${MEAL_DAILY_CAP} left today · photo must be taken in the app`
              : `Back to ${MEAL_DAILY_CAP} tomorrow. The cap is what keeps the photo worth points.`}
          </Text>
        </View>
      </TouchableOpacity>

      {todayMeals.map((m) => (
        <MealCard key={m.id} meal={m} />
      ))}

      {/* ── MIND ─────────────────────────────────────────────────────────
          Consistency, never duration — the hours are shown because people
          want to see them, but the points come from the bedtime. */}
      <View style={styles.pillarHead}>
        <Text style={styles.pillarIcon}>{POINTS.mind.icon}</Text>
        <Text style={[styles.pillarName, { color: c.mind }]}>{POINTS.mind.short}</Text>
        <Text style={styles.pillarSub}>{fmtSleep(SLEEP.lastNight.totalMinutes)} last night</Text>
      </View>

      <Card>
        <View style={styles.sleepRow}>
          <SleepStat label="Asleep" value={fmtSleep(SLEEP.lastNight.totalMinutes)} />
          <SleepStat label="Bedtime" value={SLEEP.lastNight.bedtime} />
          <SleepStat label="Woke" value={SLEEP.lastNight.wakeTime} />
        </View>
        <View style={styles.sleepRow}>
          <SleepStat label="Deep" value={fmtSleep(SLEEP.lastNight.deepMinutes ?? 0)} />
          <SleepStat label="REM" value={fmtSleep(SLEEP.lastNight.remMinutes ?? 0)} />
          <SleepStat
            label="Naps"
            value={SLEEP.naps.length ? `${SLEEP.naps.length} · ${fmtSleep(SLEEP.naps.reduce((t, n) => t + n.minutes, 0))}` : 'None'}
          />
        </View>
        {SLEEP.naps.map((n) => (
          <Text key={n.start} style={styles.napLine}>
            😴 {n.start}–{n.end} · {fmtSleep(n.minutes)} · +{NAP_POINTS} HP
            {SLEEP.naps.length >= NAP_DAILY_CAP ? ` (${NAP_DAILY_CAP}/day cap)` : ''}
          </Text>
        ))}
        <Text style={styles.cappedNote}>
          Mind Points come from a consistent bedtime, not from hours slept. The duration is
          here because it is worth seeing — it is not what is scored.
        </Text>
      </Card>

      {/* ── HISTORY ──────────────────────────────────────────────────────
          One collapsible per date rather than a flat list of workouts. A day
          is also what you ate, when you slept, and the walking you did
          without pressing start. Every row carries its time and points and is
          tinted by pillar. */}
      <Text style={styles.historyHead}>History</Text>
      <DayHistory days={days} vitals={VITALS} cardWidth={cardWidth} />
    </ScreenContainer>
  );
}

/** One imported reading. Renders nothing at all when the watch didn't send it. */
function Vital({
  label,
  value,
  unit,
  tint,
}: {
  label: string;
  value?: number;
  unit: string;
  tint: string;
}) {
  const styles = useStyles();
  if (value === undefined) return null;
  return (
    <View style={styles.vital}>
      <Text style={[styles.vitalValue, { color: tint }]}>{value}</Text>
      <Text style={styles.vitalUnit}>{unit}</Text>
      <Text style={styles.vitalLabel}>{label}</Text>
    </View>
  );
}

function SleepStat({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.sleepValue}>{value}</Text>
      <Text style={styles.sleepLabel}>{label}</Text>
    </View>
  );
}

/** One imported workout, with every metric the watch attached to it. */
function WorkoutCard({ session, cardWidth }: { session: WorkoutSession; cardWidth: number }) {
  const c = useTheme();
  const styles = useStyles();
  const meta = TYPE_META[session.type];
  const endedAt = new Date(new Date(session.startedAt).getTime() + session.durationSec * 1000);

  return (
    <Card>
      <View style={styles.wRow}>
        <Text style={styles.wIcon}>{meta.icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.wTitle}>{meta.label}</Text>
          <Text style={styles.wTime}>
            {session.startedAt.slice(11, 16)}–
            {`${endedAt.getHours()}`.padStart(2, '0')}:{`${endedAt.getMinutes()}`.padStart(2, '0')}
            {' · '}
            {fmtDuration(session.durationSec)}
          </Text>
        </View>
        <Text style={[styles.wPoints, { color: c.heart }]}>+{session.points}</Text>
      </View>

      <View style={styles.wMetrics}>
        <Vital label="Distance" value={session.distanceKm} unit="km" tint={c.text} />
        {session.steps > 0 && <Vital label="Steps" value={session.steps} unit="" tint={c.text} />}
        <Vital label="Avg HR" value={session.avgHeartRate} unit="bpm" tint={c.text} />
        <Vital label="Peak HR" value={session.maxHeartRate} unit="bpm" tint={c.text} />
      </View>

      {session.route ? (
        <RoutePreview route={session.route} width={cardWidth - spacing.lg * 2} height={90} />
      ) : (
        <NoRoutePlaceholder width={cardWidth - spacing.lg * 2} height={90} />
      )}
      {session.distanceCheck && (
        <DistanceCheckRow check={session.distanceCheck} type={session.type} />
      )}
    </Card>
  );
}

/** '2026-08-16T15:02:00' -> '15:02'. */
function fmtClock(iso: string): string {
  return iso.slice(11, 16);
}

// SessionRow is gone: a workout is a row in the day history now, and its
// route and distance check moved into ActivityRow with it.

function DistanceCheckRow({ check, type }: { check: DistanceCheck; type: SessionType }) {
  const c = useTheme();
  const styles = useStyles();
  if (check.gpsUnavailable) {
    return (
      <View style={styles.checkWrap}>
        <Text style={styles.checkIcon}>ℹ️</Text>
        <Text style={styles.checkText}>
          No GPS signal — counted at base rate. Indoor sessions can't be cross-checked.
        </Text>
      </View>
    );
  }

  const ok = check.agrees;
  return (
    <View style={styles.checkWrap}>
      <Text style={styles.checkIcon}>{ok ? '✅' : '⚠️'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[styles.checkTitle, { color: ok ? c.primary : c.accent }]}>
          {ok ? 'Distance confirmed' : 'Flagged for review'}
        </Text>
        <Text style={styles.checkText}>
          GPS {check.gpsKm.toFixed(2)} km ·{' '}
          {type === 'cycle' ? 'no step data' : `steps ${check.sensorKm.toFixed(2)} km`}
          {type !== 'cycle' && ` · ${check.variancePct.toFixed(0)}% apart`}
        </Text>
      </View>
    </View>
  );
}

/**
 * The day history — one collapsible per date, newest first.
 *
 * Today opens by default and the rest stay shut: the point of the collapse is
 * that a fortnight of history is available without a fortnight of scrolling.
 * Each header carries that day's HP, so the list is useful closed.
 */
function DayHistory({
  days,
  vitals,
  cardWidth,
}: {
  days: DayEntry[];
  vitals: FitnessVitals;
  cardWidth: number;
}) {
  const c = useTheme();
  const styles = useStyles();

  return (
    <View style={{ gap: spacing.md }}>
      {days.map((d, i) => (
        <Collapsible
          key={d.date}
          icon={i === 0 ? '📅' : '🗓️'}
          eyebrow={i === 0 ? 'TODAY' : dayLabel(d.date)}
          title={fmtDay(d.date)}
          value={`${d.total} HP`}
          accent={c.health}
          defaultOpen={i === 0}
        >
          <View style={{ gap: spacing.sm }}>
            {d.activities.length === 0 && (
              <Text style={styles.emptyDay}>Nothing recorded. A rest day counts as one.</Text>
            )}
            {d.activities.map((a) => (
              <ActivityRow key={a.id} activity={a} cardWidth={cardWidth} />
            ))}
          </View>

          {/* The daily cap is explained where it bit, not hidden. */}
          {d.capped && (
            <Text style={styles.cappedNote}>
              Trimmed to the daily cap. Going further is good for you — it just stops paying, so
              one huge day can't outweigh a month of showing up.
            </Text>
          )}

          {/* Vitals sit with the workouts rather than as a section of their
              own: VO₂ max moves over weeks, so it is context for a history
              rather than a peer of it. */}
          {i === 0 && (
            <Text style={styles.vitalsFooter}>
              🫀 VO₂ max {vitals.vo2Max?.toFixed(1) ?? '—'} · resting {vitals.restingHeartRate ?? '—'} bpm
              {'\n'}Read from {vitals.source} on {vitals.vo2MaxUpdatedAt}. Never self-reported, never ranked on.
            </Text>
          )}
        </Collapsible>
      ))}
    </View>
  );
}

const KIND_ICON: Record<DayActivity['kind'], string> = {
  workout: '🏃',
  steps: '👟',
  meal: '🍽️',
  sleep: '🌙',
  nap: '😴',
};

function ActivityRow({ activity, cardWidth }: { activity: DayActivity; cardWidth: number }) {
  const c = useTheme();
  const styles = useStyles();
  const colour = c[activity.pillar];

  // A workout row keeps the route map and the distance check that used to
  // live on the old session card. Those ARE the verification — dropping them
  // would leave a "✓" with nothing behind it — so they moved into the row
  // rather than being lost with the section.
  const session =
    activity.kind === 'workout' ? SESSIONS.find((w) => w.id === activity.id) : undefined;

  return (
    <View>
    <View style={styles.actRow}>
      <Text style={styles.actTime}>{activity.at.slice(11, 16)}</Text>
      <View style={[styles.actDot, { backgroundColor: colour }]} />
      <Text style={styles.actIcon}>{KIND_ICON[activity.kind]}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.actLabel} numberOfLines={1}>
          {activity.label}
          {activity.verified && <Text style={{ color: c.primary }}> ✓</Text>}
        </Text>
        {activity.detail ? (
          <Text style={styles.actDetail} numberOfLines={1}>
            {activity.detail}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.actPoints, { color: activity.points > 0 ? colour : c.textFaint }]}>
        {activity.points > 0 ? `+${activity.points}` : '—'}
      </Text>
    </View>

    {session && (
      <View style={styles.actSession}>
        {session.route ? (
          <RoutePreview route={session.route} width={cardWidth - spacing.xl} height={92} />
        ) : (
          <NoRoutePlaceholder width={cardWidth - spacing.xl} height={92} />
        )}
        {session.distanceCheck && <DistanceCheckRow check={session.distanceCheck} type={session.type} />}
      </View>
    )}
    </View>
  );
}

function fmtDay(date: string): string {
  return new Date(date + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

function dayLabel(date: string): string {
  const days = Math.round((Date.parse(MOCK_TODAY) - Date.parse(date)) / 86400000);
  return days === 1 ? 'YESTERDAY' : `${days} DAYS AGO`;
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  syncLine: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  syncBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primary + '14',
  },
  syncBtnBusy: { opacity: 0.55 },
  syncBtnText: { ...typography.captionBold, color: colors.primary },

  pillarHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  pillarIcon: { fontSize: 18 },
  pillarName: { ...typography.label },
  pillarSub: { ...typography.tiny, color: colors.textFaint, flex: 1, textAlign: 'right' },

  vitalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  vital: {
    // Fixed basis, no grow: with flexGrow the last tile on a row stretched to
    // fill it, so a 4-metric workout rendered three normal tiles and one
    // full-width one that looked like a different kind of thing.
    flexGrow: 0,
    flexBasis: '31.5%',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  vitalValue: { ...typography.h3, color: colors.text },
  vitalUnit: { ...typography.tiny, color: colors.textFaint },
  vitalLabel: { ...typography.tiny, color: colors.textDim, marginTop: 2 },

  snapTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.soul + '55',
    padding: spacing.lg,
  },
  snapTileSpent: { borderColor: colors.border, opacity: 0.7 },
  snapIcon: { fontSize: 26 },
  snapLabel: { ...typography.bodyBold, color: colors.text },
  snapSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2, lineHeight: 15 },

  napLine: { ...typography.caption, color: colors.textDim, marginTop: spacing.md },

  historyHead: { ...typography.h3, color: colors.text, marginTop: spacing.xl, marginBottom: spacing.sm },

  wRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wIcon: { fontSize: 26 },
  wTitle: { ...typography.bodyBold, color: colors.text },
  wTime: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  wPoints: { ...typography.h3 },
  wMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.md },

  title: { ...typography.h2, color: colors.text },







  sleepRow: { flexDirection: 'row', marginBottom: spacing.lg },
  sleepValue: { ...typography.bodyBold, color: colors.text },
  sleepLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },

  actRow: { flexDirection: 'row', alignItems: 'center' },
  actTime: { ...typography.tiny, color: colors.textFaint, width: 40 },
  actDot: { width: 6, height: 6, borderRadius: 3, marginRight: spacing.sm },
  actIcon: { fontSize: 15, width: 22 },
  actLabel: { ...typography.caption, color: colors.text, fontWeight: '700' },
  actDetail: { ...typography.tiny, color: colors.textFaint, marginTop: 1 },
  actPoints: { ...typography.captionBold, marginLeft: spacing.sm },
  actSession: { marginLeft: 68, marginTop: spacing.sm, marginBottom: spacing.sm },
  emptyDay: { ...typography.caption, color: colors.textFaint },
  cappedNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md },
  vitalsFooter: {
    ...typography.tiny,
    color: colors.textFaint,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },



  checkWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  checkIcon: { fontSize: 14, marginTop: 1 },
  checkTitle: { ...typography.captionBold },
  checkText: { ...typography.caption, color: colors.textDim, flex: 1, marginTop: 1 },

});
