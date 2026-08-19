import { useState, useMemo } from 'react';
import { captureMeal } from '../lib/mealCamera';
import { Alert, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Card, ScreenContainer } from '../components/ui';
import { NoRoutePlaceholder, RoutePreview } from '../components/RoutePreview';
import { Collapsible } from '../components/Collapsible';
import { radii, spacing, typography } from '../theme/theme';
import { Palette, pillarInk } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import {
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
import { DayActivity, DayEntry, dayMomentum, recentDays } from '../data/dayLog';
import { Fill } from '../components/Fill';
import { NAP_DAILY_CAP, NAP_POINTS } from '../data/scoring';
import { POINTS } from '../data/points';

const TYPE_META: Record<SessionType, { label: string; icon: string }> = {
  walk: { label: 'Walk', icon: '🚶' },
  run: { label: 'Run', icon: '🏃' },
  cycle: { label: 'Cycle', icon: '🚴' },
};


/**
 * How far a history row's content is indented: the timestamp column, the pillar
 * dot and its gap. The route map below the row has to subtract this AND the
 * card's own padding, or it renders wider than the card it sits in — which is
 * exactly what it did, by 76pt.
 */
const HISTORY_INDENT = 68;


function fmtDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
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
 *   · then Snap a meal — the ONE thing here a watch cannot do, so it goes
 *     where a person can reach it rather than below a scroll of sensor data;
 *   · then today as a chronological timeline, every row openable;
 *   · then history, from yesterday back.
 */
export default function SessionScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const cardWidth = width - spacing.lg * 2;

  // 15 so that dropping today still leaves a fortnight of history.
  const days = useMemo(() => recentDays(15), []);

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

  const [openId, setOpenId] = useState<string | null>(null);

  // Today's timeline comes from the SAME source as the history below, so the
  // two can never disagree about what happened.
  const today = days[0];
  const todayUp = dayMomentum(days, 0);
  const todayWorkouts = useMemo(
    () => SESSIONS.filter((s) => s.startedAt.startsWith(MOCK_TODAY)),
    []
  );
  const kcalToday = todayWorkouts.reduce((t, w) => t + (w.activeKcal ?? 0), 0);

  /**
   * Opens the camera. Phase 1 stops at the shot: there is no upload and no
   * backend, so the photo is acknowledged and discarded rather than pretending
   * to have been logged. Wiring it to a real MealPost is Phase 2 work — see
   * SPEC.md — and faking it here would put a meal in the ledger that no
   * verification ever saw.
   */
  const snapMeal = async () => {
    const shot = await captureMeal();
    if (!shot) return;
    Alert.alert(
      'Photo taken',
      `Captured at ${shot.takenAt.slice(11, 16)}. ${
        mealsLeft > 0
          ? `That's +${MEAL_POINTS} HP once accounts exist.`
          : `Today's ${MEAL_DAILY_CAP} are already logged, so this one earns nothing — it is still a record.`
      } Nothing is uploaded yet, and nothing is read from the picture.`
    );
  };
  const mealsLeft = Math.max(0, MEAL_DAILY_CAP - MEAL_TOTALS.todayCount);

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

      {/* ── SNAP A MEAL ──────────────────────────────────────────────────
          Directly under Sync now, above the day.

          Everything below this is imported; this is the ONE thing the app
          needs a person for, so it sits where a person can reach it rather
          than below a scroll of watch data.

          It is never disabled. The cap limits POINTS, not photographs — and
          `MEAL_TOTALS.todayCount` equals the cap in the fixtures, so a
          disabled-at-cap button was a dead control every single day. A tap
          always opens the camera; the line underneath says what it will earn. */}
      <TouchableOpacity style={styles.snapTile} activeOpacity={0.85} onPress={snapMeal}>
        <Text style={styles.snapIcon}>📷</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.snapLabel}>Snap a meal</Text>
          <Text style={styles.snapSub}>
            {mealsLeft > 0
              ? `${mealsLeft} of ${MEAL_DAILY_CAP} left today · +${MEAL_POINTS} HP · the photo has to be taken in the app`
              : `That's ${MEAL_DAILY_CAP} for today — another still logs, it just won't earn. The cap is what keeps the photo worth points.`}
          </Text>
        </View>
        <Text style={styles.snapChevron}>›</Text>
      </TouchableOpacity>

      {/* ── TODAY, IN ORDER ─────────────────────────────────────────────
          Chronological, not grouped by pillar.

          It used to be three blocks — Heart, then Soul, then Mind — which is
          how the SCORE is structured, not how a day is lived. Reading it meant
          scrolling past the afternoon to find the morning, and the 07:12 walk
          sat four screens from the 08:05 breakfast that followed it. A day is
          a sequence; this is the same shape the history below already used.

          Every row opens. The summary is what happened; the detail underneath
          is the measurements, and it differs by pillar because the interesting
          question differs — how hard for a workout, how consistent for sleep,
          how it was verified for a meal. */}
      <View style={styles.dayHead}>
        <Text style={styles.dayTotal}>{today?.total ?? 0}</Text>
        <Text style={styles.dayTotalUnit}>HP today</Text>
        {/* Day-over-day. Gains only, exactly like monthMomentum — a partial day
            is always behind a finished one, so reporting the dip would be a lie
            until the evening. */}
        {todayUp !== null && (
          <Text style={[styles.dayDelta, { color: c.primary }]}>↑ {todayUp} on yesterday</Text>
        )}
        <View style={{ flex: 1 }} />
        <PillarChip kind="heart" value={today?.heart ?? 0} />
        <PillarChip kind="mind" value={today?.mind ?? 0} />
        <PillarChip kind="soul" value={today?.soul ?? 0} />
      </View>

      {!today || today.activities.length === 0 ? (
        <Card>
          <Text style={styles.emptyDay}>
            Nothing from the watch yet today. Everyday walking still counts toward Heart
            Points — a workout is just the part it recorded separately.
          </Text>
        </Card>
      ) : (
        <Card style={{ padding: 0 }}>
          {today.activities.map((a, i) => (
            <TodayRow
              key={a.id}
              activity={a}
              cardWidth={cardWidth}
              divided={i > 0}
              open={openId === a.id}
              onPress={() => setOpenId(openId === a.id ? null : a.id)}
              vitals={VITALS}
            />
          ))}
        </Card>
      )}

      <Text style={styles.vitalsFooter}>
        From {VITALS.source}, synced {fmtClock(syncedAt)}. Tap any row for the full
        measurements.
      </Text>

      {/* Day-level readings — they belong to no single moment, so they sit
          under the timeline rather than inside it. */}
      <View style={styles.vitalGrid}>
        <Vital label="Resting HR" value={VITALS.restingHeartRate} unit="bpm" tint={c.heart} />
        <Vital label="Peak today" value={peakToday || undefined} unit="bpm" tint={c.heart} />
        <Vital label="Burned" value={kcalToday || undefined} unit="kcal active" tint={c.heart} />
        <Vital label="VO₂ max" value={VITALS.vo2Max} unit="ml/kg/min" tint={c.heart} />
        <Vital label="HRV" value={VITALS.hrvMs} unit="ms" tint={c.heart} />
        <Vital label="Recovery" value={VITALS.cardioRecoveryBpm} unit="bpm in 1 min" tint={c.heart} />
      </View>

      {/* ── HISTORY ──────────────────────────────────────────────────────
          One collapsible per date rather than a flat list of workouts. A day
          is also what you ate, when you slept, and the walking you did
          without pressing start. Every row carries its time and points and is
          tinted by pillar. */}
      <Text style={styles.historyHead}>History</Text>
      <Text style={styles.historySub}>
        From yesterday back. Today is the timeline above.
      </Text>
      <DayHistory
        days={days.slice(1)}
        vitals={VITALS}
        cardWidth={cardWidth}
        openId={openId}
        onToggle={(id) => setOpenId(openId === id ? null : id)}
      />
    </ScreenContainer>
  );
}

/** The gains-only day comparison. Renders nothing when there is no gain. */
function DayDelta({ up }: { up: number | null }) {
  const c = useTheme();
  const styles = useStyles();
  if (up === null) return null;
  return <Text style={[styles.momentum, { color: c.primary }]}>↑ {up} on the day before</Text>;
}

/** A pillar's share of today, for the header strip. */
function PillarChip({ kind, value }: { kind: 'heart' | 'mind' | 'soul'; value: number }) {
  const c = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.pChip}>
      <Text style={styles.pChipIcon}>{POINTS[kind].icon}</Text>
      <Text style={[styles.pChipValue, { color: pillarInk(kind, c) }]}>{value}</Text>
    </View>
  );
}

/**
 * One moment of today, openable.
 *
 * Closed it is the same row the history uses. Open, it shows what the watch
 * actually measured — and what that is depends on the pillar, because the
 * useful question does: a workout asks "how hard", a night asks "how
 * consistent", a meal asks "how was it verified". A single shared detail panel
 * would have to answer all three badly.
 */
function TodayRow({
  activity,
  cardWidth,
  divided,
  open,
  onPress,
  vitals,
}: {
  activity: DayActivity;
  cardWidth: number;
  divided: boolean;
  open: boolean;
  onPress: () => void;
  /** Day-level readings, shown as context beside a workout's own metrics. */
  vitals: FitnessVitals;
}) {
  const c = useTheme();
  const styles = useStyles();
  const colour = c[activity.pillar];
  const session =
    activity.kind === 'workout' ? SESSIONS.find((w) => w.id === activity.id) : undefined;
  const routeWidth = cardWidth - spacing.lg * 2;

  return (
    <View style={divided ? styles.tRowDivided : undefined}>
      <TouchableOpacity style={styles.tRow} onPress={onPress} activeOpacity={0.7}>
        <Text style={styles.actTime}>{activity.at.slice(11, 16)}</Text>
        <View style={[styles.actDot, { backgroundColor: colour }]} />
        <Text style={styles.actIcon}>{KIND_ICON[activity.kind]}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.actLabel} numberOfLines={1}>
            {activity.label}
            {activity.verified && <Text style={{ color: c.primary }}> ✓</Text>}
            <Text style={styles.chevron}>{open ? '  ▾' : '  ▸'}</Text>
          </Text>
          {activity.detail ? (
            <Text style={styles.actDetail} numberOfLines={1}>
              {activity.detail}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.actPoints, { color: activity.points > 0 ? pillarInk(activity.pillar, c) : c.textFaint }]}>
          {activity.points > 0 ? `+${activity.points}` : '—'}
        </Text>
      </TouchableOpacity>

      {open && (
        <View style={styles.tDetail}>
          {session ? (
            <>
              <View style={styles.wMetrics}>
                <Vital label="Distance" value={session.distanceKm} unit="km" tint={c.text} />
                {session.steps > 0 && <Vital label="Steps" value={session.steps} unit="" tint={c.text} />}
                <Vital label="Duration" value={Math.round(session.durationSec / 60)} unit="min" tint={c.text} />
                <Vital label="Avg HR" value={session.avgHeartRate} unit="bpm" tint={c.text} />
                <Vital label="Peak HR" value={session.maxHeartRate} unit="bpm" tint={c.text} />
                <Vital label="Burned" value={session.activeKcal} unit="kcal" tint={c.text} />
                <Vital label="Resting HR" value={vitals.restingHeartRate} unit="bpm" tint={c.textDim} />
                <Vital label="HRV" value={vitals.hrvMs} unit="ms" tint={c.textDim} />
                <Vital label="Recovery" value={vitals.cardioRecoveryBpm} unit="bpm in 1 min" tint={c.textDim} />
              </View>
              {session.route ? (
                <RoutePreview route={session.route} width={routeWidth} height={92} />
              ) : (
                <NoRoutePlaceholder width={routeWidth} height={92} />
              )}
              {session.distanceCheck && (
                <DistanceCheckRow check={session.distanceCheck} type={session.type} />
              )}
              <Text style={styles.cappedNote}>{paceNote(session)}</Text>
            </>
          ) : activity.pillar === 'mind' ? (
            <>
              <View style={styles.wMetrics}>
                <Vital label="Asleep" value={Math.round(SLEEP.lastNight.totalMinutes / 6) / 10} unit="hours" tint={c.text} />
                <Vital label="Deep" value={SLEEP.lastNight.deepMinutes} unit="min" tint={c.text} />
                <Vital label="REM" value={SLEEP.lastNight.remMinutes} unit="min" tint={c.text} />
                <Vital label="Consistency" value={SLEEP.consistencyScore} unit="%" tint={c.text} />
                <Vital label="Breathing" value={VITALS.respiratoryRate} unit="per min" tint={c.text} />
              </View>
              <Text style={styles.cappedNote}>
                Asleep {SLEEP.lastNight.bedtime}, awake {SLEEP.lastNight.wakeTime}. Mind Points
                come from how close that bedtime is to your usual one — {SLEEP.consistencyScore}%
                — never from the hours. Your seven-night average is{' '}
                {fmtSleep(SLEEP.avgMinutes)}.
              </Text>
            </>
          ) : (
            <>
              <View style={styles.wMetrics}>
                <Vital label="Earned" value={activity.points} unit="HP" tint={c.text} />
                <Vital label="Today" value={MEAL_TOTALS.todayCount} unit={`of ${MEAL_DAILY_CAP}`} tint={c.text} />
              </View>
              <Text style={styles.cappedNote}>
                {activity.verified
                  ? 'Photographed in the app and device-attested, which is what makes it count.'
                  : 'Not verified — a meal only earns points when the photo is taken in the app.'}
                {' '}Every logged meal is worth the same {MEAL_POINTS} HP. Nothing here grades
                what was on the plate.
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  );
}

/**
 * One line of analysis against the person's OWN recent workouts — never
 * against anyone else's. Silent when there is nothing to compare with.
 */
function paceNote(session: WorkoutSession): string {
  const peers = SESSIONS.filter((w) => w.type === session.type && w.id !== session.id);
  if (peers.length === 0 || session.durationSec === 0) return '';
  const paceOf = (w: WorkoutSession) => w.durationSec / 60 / Math.max(0.1, w.distanceKm);
  const mine = paceOf(session);
  const avg = peers.reduce((t, w) => t + paceOf(w), 0) / peers.length;
  const deltaPct = Math.round(((avg - mine) / avg) * 100);
  const pace = `${Math.floor(mine)}:${String(Math.round((mine % 1) * 60)).padStart(2, '0')} per km`;
  if (Math.abs(deltaPct) < 3) return `${pace} — about your usual for a ${session.type}.`;
  return deltaPct > 0
    ? `${pace} — ${deltaPct}% quicker than your usual ${session.type}.`
    : `${pace} — ${Math.abs(deltaPct)}% steadier than your usual ${session.type}.`;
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
  openId,
  onToggle,
}: {
  days: DayEntry[];
  vitals: FitnessVitals;
  cardWidth: number;
  openId: string | null;
  onToggle: (id: string) => void;
}) {
  const c = useTheme();
  const styles = useStyles();

  return (
    <View style={{ gap: spacing.md }}>
      {days.map((d, di) => (
        <Collapsible
          key={d.date}
          icon="🗓️"
          // Labelled from the DATE, never the index. It was `i === 0 ? 'TODAY'`,
          // which kept saying TODAY after the list started at yesterday — an
          // index is a position in an array, not a day.
          eyebrow={dayLabel(d.date)}
          title={fmtDay(d.date)}
          value={`${d.total} HP`}
          accent={c.health}
        >
          {/* Same gains-only comparison the day header uses, against the day
              before this one. */}
          <DayDelta up={dayMomentum(days, di)} />

          <View style={styles.histCard}>
            {d.activities.length === 0 && (
              <Text style={styles.emptyDay}>Nothing recorded. A rest day counts as one.</Text>
            )}
            {/* The SAME row component today uses, so a past day opens to the
                same measurements rather than a thinner summary of them. */}
            {d.activities.map((a, i) => (
              <TodayRow
                key={a.id}
                activity={a}
                cardWidth={cardWidth - spacing.lg * 2}
                divided={i > 0}
                open={openId === a.id}
                onPress={() => onToggle(a.id)}
                vitals={vitals}
              />
            ))}
          </View>

          {/* The daily cap is explained where it bit, not hidden. */}
          {d.capped && (
            <Text style={styles.cappedNote}>
              Trimmed to the daily cap. Going further is good for you — it just stops paying, so
              one huge day can't outweigh a month of showing up.
            </Text>
          )}
        </Collapsible>
      ))}
    </View>
  );
}

/**
 * Row glyphs. `meal` tracks POINTS.soul.icon deliberately — the two used to be
 * an empty plate and a salad in different places, which is how one pillar ends
 * up looking like two things.
 */
const KIND_ICON: Record<DayActivity['kind'], string> = {
  workout: '🏃',
  steps: '👟',
  meal: POINTS.soul.icon,
  sleep: '🌙',
  nap: '😴',
};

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
  dayHead: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs, marginTop: spacing.xl, marginBottom: spacing.sm },
  dayTotal: { ...typography.h1, color: colors.text },
  dayTotalUnit: { ...typography.caption, color: colors.textDim },
  dayDelta: { ...typography.captionBold, marginLeft: spacing.sm },
  momentum: { ...typography.captionBold, marginBottom: spacing.sm },
  pChip: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: spacing.sm },
  pChipIcon: { fontSize: 13 },
  pChipValue: { ...typography.captionBold },

  tRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg },
  tRowDivided: { borderTopWidth: 1, borderTopColor: colors.border },
  tDetail: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  chevron: { color: colors.textFaint },

  historySub: { ...typography.caption, color: colors.textFaint, marginBottom: spacing.md },
  histCard: {
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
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
    // Sync now sits directly above and is also a control; without this they
    // read as one stacked block of buttons rather than a header and an action.
    marginTop: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.soul + '55',
    padding: spacing.lg,
  },
  snapChevron: { ...typography.h3, color: colors.textFaint },
  snapIcon: { fontSize: 26 },
  snapLabel: { ...typography.bodyBold, color: colors.text },
  snapSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2, lineHeight: 15 },


  historyHead: { ...typography.h3, color: colors.text, marginTop: spacing.xl, marginBottom: spacing.sm },

  wRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wIcon: { fontSize: 26 },
  wTitle: { ...typography.bodyBold, color: colors.text },
  wTime: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  wPoints: { ...typography.h3 },
  wMetrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.md },

  title: { ...typography.h2, color: colors.text },







  sleepValue: { ...typography.bodyBold, color: colors.text },
  sleepLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },

  actTime: { ...typography.tiny, color: colors.textFaint, width: 40 },
  actDot: { width: 6, height: 6, borderRadius: 3, marginRight: spacing.sm },
  actIcon: { fontSize: 15, width: 22 },
  actLabel: { ...typography.caption, color: colors.text, fontWeight: '700' },
  actDetail: { ...typography.tiny, color: colors.textFaint, marginTop: 1 },
  actPoints: { ...typography.captionBold, marginLeft: spacing.sm },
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

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
