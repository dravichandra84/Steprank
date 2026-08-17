import { useEffect, useRef, useState, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Card, Pill, ProgressRing, ScreenContainer, StatTile } from '../components/ui';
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
  MEAL_RULES,
  MEAL_TOTALS,
  POINTS_RULES,
  SESSIONS,
  SESSION_TOTALS,
  VITALS,
  vo2Band,
} from '../data/mockData';
import { DistanceCheck, SessionType, WorkoutSession } from '../types';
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
  const band = VITALS.vo2Max ? vo2Band(VITALS.vo2Max) : null;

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

      <View style={styles.row}>
        {/* "Session points", not "This month". This tile only counts points
            from recorded workouts, but it was labelled "This month · 660
            points" while the user's actual month total is 2,164 — a third
            screen showing a fourth number for what looks like the same thing.
            Sessions are a SUBSET of the month, and the label has to say so. */}
        <StatTile
          label="Session points"
          value={`${SESSION_TOTALS.thisMonthPoints}`}
          sub={`from ${SESSION_TOTALS.thisMonthSessions} workouts this month`}
          accent={c.primary}
        />
        <StatTile
          label="Active time"
          value={`${SESSION_TOTALS.thisMonthActiveMinutes}`}
          sub="minutes this month"
          accent={c.text}
        />
      </View>

      <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
        <Collapsible
          icon="🥑"
          eyebrow={words.fuel}
          title="Meals today"
          value={`${MEAL_TOTALS.todayCount}/${MEAL_DAILY_CAP}`}
          accent={c.fuel}
        >
          <TouchableOpacity
            style={[styles.mealBtn, MEAL_TOTALS.todayCount >= MEAL_DAILY_CAP && styles.mealBtnDisabled]}
            activeOpacity={0.85}
            disabled={MEAL_TOTALS.todayCount >= MEAL_DAILY_CAP}
          >
            <Text style={styles.mealBtnText}>📷 Snap a meal</Text>
          </TouchableOpacity>

          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            {MEALS.map((m) => (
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

        <Collapsible
          icon="🫀"
          eyebrow="FITNESS"
          title="Cardio & vitals"
          value={VITALS.vo2Max?.toFixed(1) ?? '—'}
          accent={c.electric}
        >
          <View style={styles.vitalsRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.vitalLabel}>VO₂ max</Text>
              <View style={styles.vitalValueRow}>
                <Text style={styles.vitalValue}>{VITALS.vo2Max?.toFixed(1) ?? '—'}</Text>
                {band && <Pill label={band.label} color={band.color} />}
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.vitalLabel}>Resting HR</Text>
              <Text style={styles.vitalValue}>{VITALS.restingHeartRate ?? '—'} bpm</Text>
            </View>
          </View>
          <Text style={styles.vitalSource}>
            Read from {VITALS.source} · updated {VITALS.vo2MaxUpdatedAt}. Not self-reported, and
            not used for ranking.
          </Text>
        </Collapsible>

        <Collapsible
          icon="📜"
          eyebrow="RULES"
          title="How points work"
          accent={c.textDim}
        >
          {POINTS_RULES.map((r) => (
            <View key={r} style={styles.ruleRow}>
              <Text style={styles.ruleDot}>•</Text>
              <Text style={styles.ruleText}>{r}</Text>
            </View>
          ))}
        </Collapsible>

        <Collapsible
          icon="📋"
          eyebrow="HISTORY"
          title="Recent sessions"
          value={`${SESSIONS.length}`}
          accent={c.sweat}
          defaultOpen
        >
          <View style={{ gap: spacing.sm }}>
            {SESSIONS.map((s) => (
              <SessionRow key={s.id} session={s} cardWidth={cardWidth - spacing.lg * 2} />
            ))}
          </View>
        </Collapsible>
      </View>
    </ScreenContainer>
  );
}

function SessionRow({ session, cardWidth }: { session: WorkoutSession; cardWidth: number }) {
  const c = useTheme();
  const styles = useStyles();
  const meta = TYPE_META[session.type];
  const check = session.distanceCheck;

  return (
    <Card>
      <View style={styles.sessionRow}>
        <Text style={styles.sessionIcon}>{meta.icon}</Text>
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={styles.sessionTitleRow}>
            <Text style={styles.sessionTitle}>{meta.label}</Text>
            {session.status === 'verified' && <Pill label="✓ VERIFIED" color={c.primary} />}
          </View>
          <Text style={styles.sessionMeta}>{fmtDate(session.startedAt)}</Text>
          <Text style={styles.sessionStats}>
            {fmtDuration(session.durationSec)} · {session.distanceKm} km
            {session.avgHeartRate ? ` · ${session.avgHeartRate} bpm avg` : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.sessionPoints}>{session.points}</Text>
          <Text style={styles.sessionPointsLabel}>pts</Text>
        </View>
      </View>

      <View style={{ marginTop: spacing.md }}>
        {session.route ? (
          <RoutePreview route={session.route} width={cardWidth} />
        ) : (
          <NoRoutePlaceholder width={cardWidth} />
        )}
      </View>

      {check && <DistanceCheckRow check={check} type={session.type} />}
    </Card>
  );
}

/**
 * Side-by-side of the two independent distance measurements. This is the part
 * that makes a session hard to fake: steps and GPS have to tell the same story.
 */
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

  vitalsRow: { flexDirection: 'row', gap: spacing.lg },
  vitalLabel: { ...typography.tiny, color: colors.textDim, textTransform: 'uppercase', letterSpacing: 0.6 },
  vitalValueRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  vitalValue: { ...typography.h2, color: colors.text, marginTop: 4 },
  vitalSource: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md },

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

  mealHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  mealHeadline: { ...typography.bodyBold, color: colors.text },
  mealSub: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  mealBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  mealBtnDisabled: { backgroundColor: colors.neutral },
  mealBtnText: { ...typography.captionBold, color: colors.bg },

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
