import { useEffect, useRef, useState, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card, ProgressRing, ScreenContainer } from '../components/ui';
import { Collapsible } from '../components/Collapsible';
import { ChartScale, InteractiveChart } from '../components/InteractiveChart';
import { radii, spacing, typography, words } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { useApp } from '../context/AppContext';
import {
  ACTIVE_DAYS_THIS_MONTH,
  ALL_CLANS,
  MEALS,
  MEAL_DAILY_CAP,
  MEAL_POINTS,
  MEAL_TOTALS,
  MOCK_TODAY,
  MONTH_HP,
  MOVEMENT_TOTALS,
  MY_CLAN_GLOBAL_RANK,
  MY_CLAN_MEMBERS,
  MY_COMMUNITY,
  SLEEP,
  SLEEP_CHART,
  STEP_CHART,
  MONTH_MOMENTUM,
  STREAK,
  TODAY_STEPS,
  buildScore,
  fmtSleep,
  todayPointsByPillar,
} from '../data/mockData';
import { MealCard } from '../components/MealCard';
import { BadgeGrid } from '../components/BadgeGrid';
import { BadgeCelebration } from '../components/BadgeCelebration';
import { FillOpacity, fillDelay } from '../components/Fill';
import { Badge, RARITY, RARITY_ORDER } from '../data/badges';
import { MY_BADGES, MY_BADGE_STATS, myUnseenEarnedBadges } from '../data/mockData';
import { CoachCard } from '../components/CoachCard';
import { daysUntilMonthReset } from '../data/tiers';
import { dailyTargetFor, ageFromBirthYear } from '../data/ageTargets';
import { rankedMembers } from '../data/community';
import { HEALTH, POINTS } from '../data/points';
import { multiplierFor } from '../data/multiplier';
import { currentWeather } from '../data/weather';
import { coachNudge } from '../data/coach';
import { dayIndexOf } from '../data/practice';
import { dayMomentum, recentDays } from '../data/dayLog';
import { displayName } from '../data/identity';
import { TodayStackParamList } from '../navigation/types';


/** Matches Collapsible's 220ms so sibling slides stay in step with it. */
const LAYOUT = LinearTransition.duration(220);


export default function TodayScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { profile, updateProfile } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<TodayStackParamList>>();
  const goal = profile?.dailyGoal ?? 8000;

  const [stepScale, setStepScale] = useState<ChartScale>('day');
  const [sleepScale, setSleepScale] = useState<ChartScale>('day');

  const score = buildScore();
  // One multiplier, weighted toward streak over scattered active days.
  const mult = multiplierFor(ACTIVE_DAYS_THIS_MONTH, STREAK.current);

  // Points earned today, per pillar — the headline figure on each ring.
  // The raw metric (steps, meals, hours slept) sits underneath as context.
  const pts = todayPointsByPillar();
  const todayMeals = MEALS.filter((m) => m.loggedAt.startsWith(MOCK_TODAY));

  // The ideal day for this person's age and build — the target the hero counts toward.
  const target = dailyTargetFor(
    profile?.birthYear ? ageFromBirthYear(profile.birthYear) : 30,
    profile?.heightCm,
    profile?.weightKg
  );

  const clanRanked = rankedMembers(MY_CLAN_MEMBERS);
  const meInClan = clanRanked.find((m) => m.id === 'self');
  const myRankInClan = meInClan?.rank ?? 0;
  const myShareOfClan = meInClan?.sharePct ?? 0;

  const weather = currentWeather();

  const now = new Date();

  // ── The coach ───────────────────────────────────────────────────────────
  // At most one nudge, and often none — see data/coach.ts for why silence is
  // the design rather than a gap in it.
  // Undefined means on: profiles saved before the coach existed shouldn't have
  // to opt in to a feature they've never seen. Settings → Coach turns it off.
  const coachOn = profile?.coachEnabled ?? true;
  // Memoised: this walked the day generator on every render, and the coach
  // re-runs on every state change on this screen.
  const yesterdayDelta = useMemo(() => dayMomentum(recentDays(2), 0), []);

  const nudge = coachNudge({
    hour: now.getHours(),
    todayPoints: score.total,
    idealPoints: target.idealHealthPoints,
    streakDays: STREAK.current,
    freezeDaysAvailable: STREAK.freezeDaysAvailable,
    activeDaysLast7: STREAK.last7Days.filter((d) => d.hitGoal).length,
    idleHours: MOVEMENT_TOTALS.idleHours,
    weather,
    isRestDay: STREAK.last7Days[STREAK.last7Days.length - 1]?.isRestDay ?? false,
    dayIndex: dayIndexOf(),
    dayUp: yesterdayDelta,
    monthUpPct: MONTH_MOMENTUM.improving ? MONTH_MOMENTUM.deltaPct : null,
  });
  const [dismissed, setDismissed] = useState<string | null>(null);

  // ── Badge celebration ───────────────────────────────────────────────────
  // Fires for badges that are earned but not yet in `seenBadgeIds`, which is
  // what makes this a real event rather than a timer. Only ONE is ever shown:
  // an existing profile has 29 earned badges and no seen-list, and a backlog
  // of 29 popups is not a celebration. The rest are marked seen silently, so
  // from the next badge onward the queue holds exactly the one that just
  // crossed its target.
  const pending = myUnseenEarnedBadges(profile?.seenBadgeIds);
  const [celebrating, setCelebrating] = useState<Badge | null>(null);
  const celebrated = useRef(false);

  useEffect(() => {
    // The ref, not the dependency array, is what guarantees this runs once.
    // `updateProfile` is rebuilt on every profile change, so this effect re-runs
    // whenever the profile does — and its own write changes the profile. Today
    // that terminates because the write empties `pending`, but relying on the
    // effect's own side effect to stop the effect is one edit away from an
    // update loop. (Forcing `pending` non-empty during testing produced exactly
    // that: "Maximum update depth exceeded".)
    if (celebrated.current || !profile || pending.length === 0) return;
    celebrated.current = true;
    setCelebrating(pending[0]);
    // Everything unseen is recorded now rather than on dismiss — otherwise
    // closing the app mid-celebration would replay the same badge forever.
    updateProfile({ seenBadgeIds: MY_BADGES.filter((b) => b.earned).map((b) => b.id) });
  }, [profile, pending, updateProfile]);


  // Heart, Mind, Soul — the order the points are named in, everywhere.
  // The rings used to run Heart / Soul / Mind while the hero label, the
  // leaderboard breakdown and POINT_ORDER all said Heart / Mind / Soul, so the
  // three rings and the bar directly above them disagreed about their own
  // sequence. One order, and it is this one.
  const pillars = [
    {
      key: 'heart',
      word: POINTS.heart.short,
      icon: POINTS.heart.icon,
      color: c.heart,
      progress: TODAY_STEPS / goal,
      points: pts.heart,
      detail: (TODAY_STEPS / 1000).toFixed(1) + 'k steps',
    },
    {
      key: 'mind',
      word: POINTS.mind.short,
      icon: POINTS.mind.icon,
      color: c.mind,
      progress: SLEEP.lastNight.totalMinutes / SLEEP.targetMinutes,
      points: pts.mind,
      detail: fmtSleep(SLEEP.lastNight.totalMinutes).replace(' ', '') + ' slept',
    },
    {
      key: 'soul',
      word: POINTS.soul.short,
      icon: POINTS.soul.icon,
      color: c.soul,
      progress: MEAL_TOTALS.todayCount / MEAL_DAILY_CAP,
      points: pts.soul,
      detail: `${MEAL_TOTALS.todayCount}/${MEAL_DAILY_CAP} meals`,
    },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>
            {greeting}, {displayName(profile)}
          </Text>
          <Text style={styles.sub}>{profile?.areaName}</Text>
        </View>
        {/* Weather, not the streak. At 7am "is it worth going out now" is the
            useful thing to say; a streak counter there just nags.

            The chip is STATUS — a glyph and a temperature. The advice sentence
            that used to sit under this header now belongs to the coach, which
            already decides what the single most useful thing to say is. Two
            components offering advice three lines apart was one too many. */}
        <View
          style={[
            styles.weatherChip,
            { borderColor: (weather.goodToGo ? c.electric : c.accent) + '66' },
          ]}
        >
          <Text style={styles.weatherIcon}>{weather.icon}</Text>
          <Text style={styles.weatherTemp}>{weather.tempC}°</Text>
        </View>
      </View>


      {/* Hero: one headline number, three rings. Nothing else. */}
      <Card style={styles.hero}>
        <Text style={styles.pulseLabel}>{HEALTH.icon} HEALTH POINTS TODAY</Text>
        <Text style={styles.pulseValue}>
          {score.total}
          <Text style={styles.pulseTarget}> / {target.idealHealthPoints}</Text>
        </Text>
        <Text style={styles.pulseSub}>
          {Math.max(0, target.idealHealthPoints - score.total)} to a full day
        </Text>
        <View style={styles.pulseBar}>
          {/* Segment widths are the FIXED pillar weights (70/20/10), so what
              fills here is each segment's opacity — how much of its share has
              actually been earned. Animating the widths instead would imply
              the weights themselves change during the day. */}
          {score.pillars.map((p, i) => (
            <FillOpacity
              key={p.key}
              progress={p.normalised / 100}
              color={c[p.key]}
              delay={fillDelay(i)}
              style={{ width: `${p.weight * 100}%`, height: '100%' }}
            />
          ))}
        </View>

        <View style={styles.ringRow}>
          {pillars.map((p, i) => (
            <View key={p.key} style={styles.ringCol}>
              <ProgressRing
                progress={p.progress}
                size={84}
                strokeWidth={8}
                color={p.color}
                delay={fillDelay(i)}
              >
                <Text style={styles.ringIcon}>{p.icon}</Text>
              </ProgressRing>
              <Text style={[styles.ringWord, { color: p.color }]}>{p.word}</Text>
              <Text style={styles.ringValue}>
                {p.points} <Text style={styles.ringUnit}>pts</Text>
              </Text>
              <Text style={styles.ringDetail}>{p.detail}</Text>
            </View>
          ))}
        </View>
      </Card>

      {/* `layout` so the card slides rather than hard-jumping when it is
          dismissed, and so everything below it follows. */}
      {coachOn && nudge && dismissed !== nudge.id && (
        <Animated.View layout={LAYOUT} style={{ marginTop: spacing.md }}>
          <CoachCard nudge={nudge} onDismiss={() => setDismissed(nudge.id)} />
        </Animated.View>
      )}

      {/* Everything below is collapsed by default. */}
      <Animated.View layout={LAYOUT} style={{ gap: spacing.md, marginTop: spacing.md }}>
        {/* These three are titled by the METRIC they show, not by the pillar.
            They used to read "Heart Points — 4,500", where 4,500 was the step
            count and the user's actual heart points were 37; the Leaderboard
            uses the same words for the real figure (1,522). One label, two
            meanings, two taps apart. The pillar is still carried by the icon
            and the accent colour, which is enough. */}
        <Collapsible
          icon={POINTS.heart.icon}
          title="Steps"
          value={TODAY_STEPS.toLocaleString()}
          accent={c.heart}
        >
          <InteractiveChart
            data={STEP_CHART}
            scale={stepScale}
            onScaleChange={setStepScale}
            color={c.heart}
            accentColor={c.hype}
            unit="steps"
          />
          <View style={styles.splitRow}>
            <Split label="everyday" value={MOVEMENT_TOTALS.incidental.toLocaleString()} />
            <Split
              label={words.sweat.toLowerCase()}
              value={MOVEMENT_TOTALS.session.toLocaleString()}
              color={c.sweat}
            />
            <Split label="active min" value={String(MOVEMENT_TOTALS.activeMinutes)} />
          </View>
        </Collapsible>

        <Collapsible
          icon={POINTS.mind.icon}
          title="Sleep"
          // Hours slept, not the consistency percentage. The percentage is what
          // SCORES, but it is not what someone opening this row wants to know —
          // "72% steady" answers a question about the month when the question
          // is "how did I sleep". The consistency figure is still inside, next
          // to the note explaining that it is the part that earns points.
          value={fmtSleep(SLEEP.lastNight.totalMinutes)}
          accent={c.mind}
        >
          <InteractiveChart
            data={SLEEP_CHART}
            scale={sleepScale}
            onScaleChange={setSleepScale}
            headline={(s) =>
              s === 'day'
                ? {
                    value: fmtSleep(SLEEP.lastNight.totalMinutes),
                    label: `Asleep ${SLEEP.lastNight.bedtime}–${SLEEP.lastNight.wakeTime}`,
                  }
                : { value: fmtSleep(SLEEP.avgMinutes), label: 'average a night' }
            }
            color={c.mind}
            unit="min"
          />
          <Text style={styles.note}>
            Scored on going to bed at a similar time — never on how long you slept. A short
            night never costs you anything.
          </Text>
        </Collapsible>

        <Collapsible
          icon={POINTS.soul.icon}
          title="Meals"
          value={`${MEAL_TOTALS.todayCount}/${MEAL_DAILY_CAP}`}
          accent={c.soul}
        >
          {todayMeals.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {todayMeals.map((m) => (
                <MealCard key={m.id} meal={m} />
              ))}
            </View>
          ) : (
            <Text style={styles.note}>
              No meals logged yet today. Photograph a meal in the app to earn{' '}
              {POINTS.soul.name}.
            </Text>
          )}
          <Text style={styles.note}>
            {MEAL_POINTS} points a meal, up to {MEAL_DAILY_CAP} a day. Kept deliberately small —
            a photo can't be verified as strictly as a workout, so it's a nudge rather than a
            way to climb. Logging a meal can only ever add points.
          </Text>
        </Collapsible>

        <Collapsible
          icon="🔥"
          title="Streak bonus"
          value={`${mult.value.toFixed(1)}×`}
          accent={c.sweat}
        >
          <View style={styles.weekRow}>
            {STREAK.last7Days.map((d, i) => (
              <View key={d.date} style={styles.dayCol}>
                <View
                  style={[
                    styles.dayDot,
                    d.isRestDay
                      ? styles.dayRest
                      : d.hitGoal
                      ? { backgroundColor: c.move }
                      : { backgroundColor: c.neutral },
                    i === STREAK.last7Days.length - 1 && styles.dayToday,
                  ]}
                >
                  <Text style={styles.dayIcon}>{d.isRestDay ? '💤' : d.hitGoal ? '✓' : ''}</Text>
                </View>
                <Text style={styles.dayLabel}>{d.date}</Text>
              </View>
            ))}
          </View>
          <View style={styles.multRow}>
            <MultPart
              label="Streak"
              value={`${mult.streakDays} days`}
              bonus={mult.streakBonus}
              color={c.sweat}
            />
            <MultPart
              label="Active days"
              value={`${mult.activeDays} this month`}
              bonus={mult.activeBonus}
              color={c.electric}
            />
          </View>
        </Collapsible>

        <Collapsible
          icon="🏆"
          title="Rank"
          value={`#${MY_CLAN_GLOBAL_RANK}`}
          accent={c.gold}
        >
          <View style={styles.rankRow}>
            <View style={styles.rankBox}>
              <Text style={styles.rankBig}>#{MY_CLAN_GLOBAL_RANK}</Text>
              <Text style={styles.rankLabel}>{MY_COMMUNITY.name}</Text>
              <Text style={styles.rankSub}>of {ALL_CLANS.length} clans in the city</Text>
            </View>
            <View style={styles.rankBox}>
              <Text style={[styles.rankBig, { color: c.move }]}>#{myRankInClan}</Text>
              <Text style={styles.rankLabel}>Within your clan</Text>
              <Text style={styles.rankSub}>
                of {MY_CLAN_MEMBERS.length} · {myShareOfClan}% of clan points
              </Text>
            </View>
          </View>
        </Collapsible>

        {/* The WHOLE badge case, not a shortlist.

            This used to show the three nearest badges and send everyone to a
            separate screen under Profile for the rest — which meant the thing
            people collect lived two taps from the thing that earns it. The full
            set is here now, grouped by rarity, still collapsed by default so it
            costs nothing to anyone not looking for it. Every medal shows its
            own progress in its own unit, and tapping one pushes its detail on
            this stack. */}
        <Collapsible
          icon="🎖️"
          title="Badges"
          value={`${MY_BADGE_STATS.earned}/${MY_BADGE_STATS.total}`}
          accent={c.hype}
        >
          <View style={{ gap: spacing.lg }}>
            {RARITY_ORDER.map((rarity) => {
              const group = MY_BADGES.filter((b) => b.rarity === rarity);
              if (group.length === 0) return null;
              const earned = group.filter((b) => b.earned).length;
              return (
                <View key={rarity}>
                  <View style={styles.badgeGroupHead}>
                    <View style={[styles.badgeGroupDot, { backgroundColor: RARITY[rarity].color }]} />
                    <Text style={[styles.badgeGroupName, { color: RARITY[rarity].color }]}>
                      {RARITY[rarity].label.toUpperCase()}
                    </Text>
                    <Text style={styles.badgeGroupCount}>
                      {earned}/{group.length}
                    </Text>
                  </View>
                  <BadgeGrid
                    badges={group}
                    onSelect={(badgeId) => navigation.navigate('BadgeDetail', { badgeId })}
                  />
                </View>
              );
            })}
          </View>
        </Collapsible>
      </Animated.View>

      {/* Friends & family used to sit here as a strip. It moved to the Clan
          screen, where the people are — Today is about your own day. */}

      <BadgeCelebration badge={celebrating} onDismiss={() => setCelebrating(null)} />

      <Text style={styles.footer}>
        {HEALTH.icon} {MONTH_HP.toLocaleString()} Health Points this month · resets in {daysUntilMonthReset()} days
      </Text>
    </ScreenContainer>
  );
}

function MultPart({
  label,
  value,
  bonus,
  color,
}: {
  label: string;
  value: string;
  bonus: number;
  color: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.multCol}>
      <Text style={[styles.multBonus, { color }]}>+{bonus.toFixed(2)}×</Text>
      <Text style={styles.multLabel}>{label}</Text>
      <Text style={styles.multValue}>{value}</Text>
    </View>
  );
}

function Split({ label, value, color: colorProp }: { label: string; value: string; color?: string }) {
  const c = useTheme();
  const styles = useStyles();
  const color = colorProp ?? c.text;
  return (
    <View style={styles.splitCol}>
      <Text style={[styles.splitValue, { color }]}>{value}</Text>
      <Text style={styles.splitLabel}>{label}</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  greeting: { ...typography.h1, color: colors.text },
  sub: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  weatherChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface + 'D9',
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  weatherIcon: { fontSize: 16 },
  weatherTemp: { ...typography.captionBold, color: colors.text },
  heatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.sweat + '1F',
    borderWidth: 1,
    borderColor: colors.sweat + '66',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  heatEmoji: { fontSize: 14 },
  heatValue: { ...typography.captionBold, color: colors.sweat },

  badgeGroupHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  badgeGroupDot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
  badgeGroupName: { ...typography.tiny, letterSpacing: 1, flex: 1 },
  badgeGroupCount: { ...typography.tiny, color: colors.textFaint },

  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    borderColor: colors.border,
    backgroundColor: colors.surface + 'DD',
  },
  pulseLabel: { ...typography.label, color: colors.textFaint },
  pulseValue: { ...typography.display, fontSize: 56, color: colors.text, marginTop: 2 },
  pulseTarget: { ...typography.h3, color: colors.textFaint },
  pulseSub: { ...typography.caption, color: colors.textDim },
  tierChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    marginTop: spacing.sm,
  },
  tierChipIcon: { fontSize: 14 },
  tierChipName: { ...typography.captionBold },
  rankRow: { flexDirection: 'row', gap: spacing.sm },
  rankBox: {
    flex: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  rankBig: { ...typography.h2, color: colors.gold },
  rankLabel: { ...typography.captionBold, color: colors.text, marginTop: 2, textAlign: 'center' },
  rankSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2, textAlign: 'center' },
  nextBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  nextBadgeIcon: { fontSize: 26 },
  nextBadgeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  nextBadgeName: { ...typography.bodyBold, color: colors.text, flex: 1 },
  nextBadgeBonus: { ...typography.tiny, color: colors.health },
  nextBadgeTrack: {
    height: 5, borderRadius: radii.pill, backgroundColor: colors.neutral,
    overflow: 'hidden', marginTop: 5,
  },
  nextBadgeFill: { height: '100%', borderRadius: radii.pill },
  nextBadgeSub: { ...typography.tiny, color: colors.textFaint, marginTop: 3 },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badgeChip: {
    width: 76,
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
  badgeIcon: { fontSize: 22 },
  badgeName: { ...typography.tiny, color: colors.textDim, textAlign: 'center', marginTop: 2 },
  pulseBar: {
    flexDirection: 'row',
    height: 6,
    width: '70%',
    borderRadius: radii.pill,
    overflow: 'hidden',
    backgroundColor: colors.neutral,
    marginTop: spacing.md,
  },
  ringRow: { flexDirection: 'row', width: '100%', marginTop: spacing.xl },
  ringCol: { flex: 1, alignItems: 'center' },
  ringIcon: { fontSize: 22 },
  ringWord: { ...typography.label, marginTop: spacing.sm },
  ringValue: { ...typography.bodyBold, color: colors.text, marginTop: 3 },
  ringUnit: { ...typography.tiny, color: colors.textFaint },
  ringDetail: { ...typography.tiny, color: colors.textFaint, marginTop: 1 },

  multRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  multCol: {
    flex: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  multBonus: { ...typography.h3 },
  multLabel: { ...typography.captionBold, color: colors.text, marginTop: 2 },
  multValue: { ...typography.tiny, color: colors.textFaint, marginTop: 1 },
  splitRow: { flexDirection: 'row', marginTop: spacing.lg },
  splitCol: { flex: 1, alignItems: 'center' },
  splitValue: { ...typography.h3 },
  splitLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },

  note: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md },

  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: spacing.xs },
  dayDot: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayRest: { backgroundColor: colors.surfaceHigh, borderWidth: 1, borderColor: colors.border },
  dayToday: { borderWidth: 2, borderColor: colors.text },
  dayIcon: { fontSize: 13, color: colors.bg, fontWeight: '900' },
  dayLabel: { ...typography.tiny, color: colors.textFaint },

  rivalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rivalText: { ...typography.caption, color: colors.textDim, flex: 1 },

  badgeReq: { ...typography.caption, color: colors.textDim },

  friendStrip: {
    marginTop: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  friendStripHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  friendStripTitle: { ...typography.bodyBold, color: colors.text },
  friendStripMore: { ...typography.tiny, color: colors.textFaint, fontWeight: '400' },
  friendRow: { flexDirection: 'row', justifyContent: 'space-between' },
  friendCol: { flex: 1, alignItems: 'center', gap: 2 },
  friendName: {
    ...typography.tiny,
    color: colors.textDim,
    marginTop: 4,
    fontWeight: '400',
    maxWidth: 60,
  },
  friendHp: { ...typography.captionBold, color: colors.health },
  friendClock: { ...typography.tiny, color: colors.textFaint, fontWeight: '400', fontSize: 9 },
  friendPip: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },

  footer: {
    ...typography.tiny,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
