import { useEffect, useRef, useState, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Card, ProgressRing, ScreenContainer, StatTile } from '../components/ui';
import { NoRoutePlaceholder, RoutePreview } from '../components/RoutePreview';
import { MealCard } from '../components/MealCard';
import { Collapsible, Reveal } from '../components/Collapsible';
import { radii, spacing, typography, words } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import {
  CO_WORKOUT_MAX_BUDDIES,
  CO_WORKOUT_MAX_DISTANCE_M,
  FRIENDS,
  MEALS,
  MEAL_DAILY_CAP,
  MEAL_POINTS,
  MEAL_RULES,
  MEAL_TOTALS,
  MOCK_TODAY,
  SLEEP,
  fmtSleep,
  SESSIONS,
  SESSION_TOTALS,
  VITALS,
} from '../data/mockData';
import { DistanceCheck, FitnessVitals, SessionType } from '../types';
import { DayActivity, DayEntry, recentDays } from '../data/dayLog';
import { Fill } from '../components/Fill';
import { NAP_DAILY_CAP, NAP_POINTS } from '../data/scoring';
import { POINTS } from '../data/points';
import { ACTIVITIES, ACTIVITY_ORDER, ActivityKind, allowanceFor } from '../data/activities';
import { MY_AGE_BAND } from '../data/mockData';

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

export default function SessionScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  // Screen padding (spacing.lg each side) plus Card padding (spacing.lg each side).
  const cardWidth = width - spacing.lg * 4;

  const [active, setActive] = useState(false);
  const [buddies, setBuddies] = useState<string[]>([]);
  const [type, setType] = useState<SessionType>('walk');
  const [activity, setActivity] = useState<ActivityKind>('walk');
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Phase 1 is mock data: heart rate is simulated so the live UI can be designed.
  // Phase 2 replaces this with a real HealthKit / Health Connect subscription.
  const [heartRate, setHeartRate] = useState(96);

  useEffect(() => {
    if (active) {
      timer.current = setInterval(() => {
        setElapsed((e) => e + 1);
        setHeartRate((hr) => {
          const drift = Math.round((Math.random() - 0.45) * 6);
          const target = type === 'run' ? 155 : type === 'cycle' ? 135 : 110;
          return Math.max(70, Math.min(185, hr + drift + (hr < target ? 1 : -1)));
        });
      }, 1000);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [active, type]);

  const start = () => {
    setElapsed(0);
    setHeartRate(92);
    setActive(true);
  };
  const stop = () => setActive(false);

  const livePoints = Math.round(elapsed / 60) * (heartRate > 120 ? 2 : 1);
  const todayMeals = MEALS.filter((m) => m.loggedAt.startsWith(MOCK_TODAY));
  const mealsLeft = Math.max(0, MEAL_DAILY_CAP - MEAL_TOTALS.todayCount);
  const days = recentDays(14);

  // Mock pace by activity; Phase 2 derives this from real GPS samples.
  const kmPerHour = type === 'run' ? 9.5 : type === 'cycle' ? 19 : 4.8;
  const liveDistanceKm = (elapsed / 3600) * kmPerHour;
  const livePace =
    liveDistanceKm > 0.02
      ? (() => {
          const secPerKm = elapsed / liveDistanceKm;
          return `${Math.floor(secPerKm / 60)}:${String(Math.round(secPerKm % 60)).padStart(2, '0')}`;
        })()
      : '—';

  if (active) {
    return (
      <ScreenContainer>
        <View style={styles.liveHeader}>
          <View style={styles.recDot} />
          <Text style={styles.liveLabel}>RECORDING · {TYPE_META[type].label.toUpperCase()}</Text>
        </View>

        <Card style={styles.liveCard}>
          <ProgressRing progress={(elapsed % 600) / 600} size={208} strokeWidth={14} color={c.danger}>
            <Text style={styles.liveTimer}>{fmtDuration(elapsed)}</Text>
            <Text style={styles.liveTimerLabel}>elapsed</Text>
          </ProgressRing>
        </Card>

        <View style={styles.row}>
          <StatTile label="Heart rate" value={`${heartRate}`} icon="❤️" sub="bpm · live from watch" accent={c.danger} />
          <StatTile label="Points" value={`${livePoints}`} sub={heartRate > 120 ? '2× cardio zone' : '1× base rate'} accent={c.accent} />
        </View>

        <View style={styles.row}>
          <StatTile
            label="Distance"
            value={liveDistanceKm.toFixed(2)}
            sub="km · from GPS"
            accent={c.text}
          />
          <StatTile
            label="Pace"
            value={livePace}
            sub="min/km"
            accent={c.text}
          />
        </View>

        <View style={styles.gpsBar}>
          <View style={styles.gpsDot} />
          <Text style={styles.gpsText}>GPS locked · route recording</Text>
        </View>

        <TouchableOpacity style={styles.stopBtn} onPress={stop} activeOpacity={0.85}>
          <Text style={styles.stopBtnText}>End session</Text>
        </TouchableOpacity>

        <Text style={styles.liveHint}>
          Keep the app open or your watch on your wrist. Sessions ended early still count —
          they're just worth fewer points.
        </Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Text style={styles.title}>{words.sweat}</Text>
      <Text style={styles.subtitle}>Verified sessions count toward prizes</Text>

      <Card style={styles.startCard}>
        <Text style={styles.startPrompt}>Start a session</Text>
        <View style={styles.typeRow}>
          {(Object.keys(TYPE_META) as SessionType[]).map((t) => {
            const activeType = t === type;
            return (
              <TouchableOpacity
                key={t}
                style={[styles.typeChip, activeType && styles.typeChipActive]}
                onPress={() => setType(t)}
                activeOpacity={0.8}
              >
                <Text style={styles.typeIcon}>{TYPE_META[t].icon}</Text>
                <Text style={[styles.typeLabel, activeType && styles.typeLabelActive]}>
                  {TYPE_META[t].label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Activity type sits behind a tap: most sessions are a plain walk or
            run, and putting thirteen options in front of that would slow down
            the common case to serve the rare one. */}
        <View style={{ marginTop: spacing.lg }}>
          <Collapsible
            icon={ACTIVITIES[activity].icon}
            title={ACTIVITIES[activity].name}
            value={ACTIVITIES[activity].bonusHp ? `+${ACTIVITIES[activity].bonusHp} HP` : undefined}
            accent={c.electric}
          >
            <View style={styles.activityGrid}>
              {ACTIVITY_ORDER.map((k) => {
                const def = ACTIVITIES[k];
                const on = k === activity;
                return (
                  <TouchableOpacity
                    key={k}
                    style={[styles.activityChip, on && styles.activityChipOn]}
                    onPress={() => setActivity(k)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.activityIcon}>{def.icon}</Text>
                    <Text style={[styles.activityLabel, on && styles.activityLabelOn]} numberOfLines={1}>
                      {def.name}
                    </Text>
                    <Text style={styles.activityBonus}>
                      {def.bonusHp ? `+${def.bonusHp}` : '—'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.activityNote}>
              {ACTIVITIES[activity].bonusHp
                ? `+${ACTIVITIES[activity].bonusHp} HP bonus, up to ${allowanceFor(activity, MY_AGE_BAND).label}. ${ACTIVITIES[activity].capReason}`
                : ACTIVITIES[activity].capReason}
            </Text>
            <Text style={styles.activityNote}>
              Needs {ACTIVITIES[activity].requires.join(', ').replace(/_/g, ' ')} from your
              watch. Without those it still counts as movement — just no bonus.
            </Text>
          </Collapsible>
        </View>

        <View style={styles.buddyRow}>
          <Text style={styles.buddyLabel}>With community</Text>
          <View style={styles.buddyChips}>
            {FRIENDS.filter((f) => f.status === 'friend').map((f) => {
              const on = buddies.includes(f.id);
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.buddyChip, on && styles.buddyChipOn]}
                  onPress={() =>
                    setBuddies((b) =>
                      on
                        ? b.filter((x) => x !== f.id)
                        : b.length >= CO_WORKOUT_MAX_BUDDIES
                        ? b
                        : [...b, f.id]
                    )
                  }
                  activeOpacity={0.8}
                >
                  <Text style={styles.buddyEmoji}>{f.avatar}</Text>
                  <Text style={[styles.buddyName, on && styles.buddyNameOn]}>{f.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {buddies.length > 0 && (
            <Text style={styles.buddyBonus}>
              Counts as a joint session if you finish within {CO_WORKOUT_MAX_DISTANCE_M}m of each
              other
            </Text>
          )}
        </View>

        <TouchableOpacity style={styles.startBtn} onPress={start} activeOpacity={0.85}>
          <Text style={styles.startBtnText}>Start {TYPE_META[type].label.toLowerCase()}</Text>
        </TouchableOpacity>
        <Text style={styles.startHint}>
          Recorded start to finish in the app, with heart rate — that's what makes it verifiable.
        </Text>
      </Card>

      {/* Session points and active time moved to Profile, where they sit
          beside the rest of the month. On this screen they were two monthly
          figures stranded on a page about starting a workout and reading
          today's history — a different question, and a different answer. */}

      <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
        <Collapsible
          icon="🥑"
          eyebrow={words.fuel}
          title="Meals today"
          value={`${MEAL_TOTALS.todayCount}/${MEAL_DAILY_CAP}`}
          accent={c.fuel}
        >
          {/* A tile, not a pill. This was a small button that — because the
              cap is 2 and the fixtures log 2 — rendered permanently greyed
              out with no explanation. It states the allowance, and when it is
              spent it says so rather than just going dim. */}
          <TouchableOpacity
            style={[styles.mealTile, mealsLeft === 0 && styles.mealTileDone]}
            activeOpacity={0.85}
            disabled={mealsLeft === 0}
          >
            <Text style={styles.mealTileIcon}>{mealsLeft > 0 ? '📷' : '✓'}</Text>
            <Text style={[styles.mealTileLabel, mealsLeft === 0 && { color: c.textDim }]}>
              {mealsLeft > 0 ? 'Snap a meal' : 'Both meals logged'}
            </Text>
            <Text style={styles.mealTileSub}>
              {mealsLeft > 0
                ? `${mealsLeft} of ${MEAL_DAILY_CAP} left today · +${MEAL_POINTS} each`
                : `Back to ${MEAL_DAILY_CAP} tomorrow`}
            </Text>
          </TouchableOpacity>

          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            {todayMeals.map((m) => (
              <MealCard key={m.id} meal={m} />
            ))}
          </View>

          <Reveal label="How meals are checked">
            {MEAL_RULES.map((r) => (
              <View key={r} style={styles.ruleRow}>
                <Text style={styles.ruleDot}>•</Text>
                <Text style={styles.ruleText}>{r}</Text>
              </View>
            ))}
          </Reveal>
        </Collapsible>


        {/* "How points work" moved to Settings → About. This screen is where
            you start a workout; policy copy sitting between your meals and
            your history was the wrong place to read it. */}

        <Collapsible
          icon={POINTS.mind.icon}
          eyebrow="SLEEP"
          title="Last night"
          value={fmtSleep(SLEEP.lastNight.totalMinutes)}
          accent={POINTS.mind.color}
        >
          <View style={styles.sleepRow}>
            <View style={styles.sleepCell}>
              <Text style={styles.sleepValue}>{fmtSleep(SLEEP.lastNight.totalMinutes)}</Text>
              <Text style={styles.sleepLabel}>asleep</Text>
            </View>
            <View style={styles.sleepCell}>
              <Text style={styles.sleepValue}>
                {SLEEP.lastNight.bedtime}–{SLEEP.lastNight.wakeTime}
              </Text>
              <Text style={styles.sleepLabel}>in bed</Text>
            </View>
            <View style={styles.sleepCell}>
              <Text style={[styles.sleepValue, { color: POINTS.mind.color }]}>
                {SLEEP.consistencyScore}%
              </Text>
              <Text style={styles.sleepLabel}>steady</Text>
            </View>
          </View>

          {/* Quality is shown, never scored. Deep and REM are what the watch
              reports; they are here because a person is entitled to their own
              measurements, not because they earn anything. */}
          <View style={styles.qualityRow}>
            {[
              { label: 'Deep', mins: SLEEP.lastNight.deepMinutes ?? 0 },
              { label: 'REM', mins: SLEEP.lastNight.remMinutes ?? 0 },
              {
                label: 'Light',
                mins:
                  SLEEP.lastNight.totalMinutes -
                  (SLEEP.lastNight.deepMinutes ?? 0) -
                  (SLEEP.lastNight.remMinutes ?? 0),
              },
            ].map((stage) => (
              <View key={stage.label} style={{ flex: 1 }}>
                <View style={styles.qualityTrack}>
                  <Fill
                    progress={stage.mins / Math.max(1, SLEEP.lastNight.totalMinutes)}
                    color={POINTS.mind.color}
                    style={styles.qualityFill}
                  />
                </View>
                <Text style={styles.qualityLabel}>
                  {stage.label} · {fmtSleep(stage.mins)}
                </Text>
              </View>
            ))}
          </View>

          {SLEEP.naps.length > 0 && (
            <View style={styles.napBlock}>
              <Text style={styles.napHead}>NAPS TODAY</Text>
              {SLEEP.naps.map((n) => (
                <View key={n.start} style={styles.napRow}>
                  <Text style={styles.napTime}>
                    {n.start}–{n.end}
                  </Text>
                  <Text style={styles.napDur}>{fmtSleep(n.minutes)}</Text>
                  <Text style={[styles.napPts, { color: POINTS.mind.color }]}>+{NAP_POINTS}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={styles.sleepNote}>
            Points come from a steady bedtime, never from how long you slept — a short night
            costs you nothing. Naps add {NAP_POINTS} each, up to {NAP_DAILY_CAP} a day, and are
            never scored by length either.
          </Text>
        </Collapsible>

        {/* ── HISTORY ───────────────────────────────────────────────────
            One collapsible per date rather than a flat list of workouts.
            Workouts were the only thing here, which made the screen say a
            day was a workout — but a day is also what you ate, when you
            slept, and the walking you did without pressing start. Every row
            carries its own time and points and is tinted by pillar. */}
        <DayHistory days={days} vitals={VITALS} cardWidth={cardWidth} />
      </View>
    </ScreenContainer>
  );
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
  const colour = POINTS[activity.pillar].color;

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
  activityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  activityChip: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  activityChipOn: { borderColor: colors.electric, backgroundColor: colors.electric + '22' },
  activityIcon: { fontSize: 20 },
  activityLabel: { ...typography.tiny, color: colors.textDim, marginTop: 2 },
  activityLabelOn: { color: colors.electric },
  activityBonus: { ...typography.tiny, color: colors.textFaint },
  activityNote: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md },
  title: { ...typography.h2, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  row: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },

  startCard: { marginTop: spacing.lg, alignItems: 'stretch' },
  startPrompt: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  typeRow: { flexDirection: 'row', gap: spacing.sm },
  typeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: { borderColor: colors.primary, backgroundColor: colors.primary + '1A' },
  typeIcon: { fontSize: 22 },
  typeLabel: { ...typography.captionBold, color: colors.textDim, marginTop: 4 },
  typeLabelActive: { color: colors.primary },
  startBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  startBtnText: { ...typography.h3, color: colors.bg },
  startHint: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md, textAlign: 'center' },

  liveHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger },
  liveLabel: { ...typography.tiny, color: colors.danger, letterSpacing: 1 },
  liveCard: { alignItems: 'center', paddingVertical: spacing.xl },
  liveTimer: { fontSize: 40, fontWeight: '800', color: colors.text, letterSpacing: -1 },
  liveTimerLabel: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  stopBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.danger,
    borderRadius: radii.pill,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  stopBtnText: { ...typography.h3, color: colors.bg },
  liveHint: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md, textAlign: 'center' },


  ruleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xs },
  ruleDot: { color: colors.primary, ...typography.body },
  ruleText: { ...typography.caption, color: colors.textDim, flex: 1 },

  buddyRow: { marginTop: spacing.lg },
  buddyLabel: { ...typography.tiny, color: colors.textDim, textTransform: 'uppercase', letterSpacing: 0.6 },
  buddyChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  buddyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buddyChipOn: { borderColor: colors.primary, backgroundColor: colors.primary + '1A' },
  buddyEmoji: { fontSize: 14 },
  buddyName: { ...typography.tiny, color: colors.textDim },
  buddyNameOn: { color: colors.primary },
  buddyBonus: { ...typography.caption, color: colors.primary, marginTop: spacing.sm },

  mealTile: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.primary + '77',
    backgroundColor: colors.primary + '1A',
    minHeight: 96,
  },
  mealTileDone: { borderColor: colors.border, backgroundColor: colors.surfaceHigh },
  mealTileIcon: { fontSize: 26 },
  mealTileLabel: { ...typography.bodyBold, color: colors.primary, marginTop: spacing.xs },
  mealTileSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },

  sleepRow: { flexDirection: 'row', marginBottom: spacing.lg },
  sleepCell: { flex: 1, alignItems: 'center' },
  sleepValue: { ...typography.bodyBold, color: colors.text },
  sleepLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  qualityRow: { flexDirection: 'row', gap: spacing.sm },
  qualityTrack: {
    height: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
  },
  qualityFill: { height: '100%', borderRadius: radii.pill },
  qualityLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 4 },
  napBlock: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  napHead: { ...typography.tiny, color: colors.textFaint, letterSpacing: 1, marginBottom: spacing.sm },
  napRow: { flexDirection: 'row', alignItems: 'center' },
  napTime: { ...typography.caption, color: colors.text, flex: 1 },
  napDur: { ...typography.caption, color: colors.textDim, marginRight: spacing.md },
  napPts: { ...typography.captionBold },
  sleepNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md },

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


  gpsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'center',
  },
  gpsDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  gpsText: { ...typography.caption, color: colors.textDim },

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

  sessionRow: { flexDirection: 'row', alignItems: 'center' },
  sessionIcon: { fontSize: 28 },
  sessionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sessionTitle: { ...typography.bodyBold, color: colors.text },
  sessionMeta: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  sessionStats: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  sessionPoints: { ...typography.h3, color: colors.accent },
  sessionPointsLabel: { ...typography.tiny, color: colors.textFaint },
});
