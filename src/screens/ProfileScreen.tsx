import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Avatar, Card, ScreenContainer, SectionTitle } from '../components/ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import { useApp } from '../context/AppContext';
import {
  LIFETIME_STATS,
  MONTH_HP,
  MY_DAILY_TARGET,
  MY_HEALTH,
  MY_HEALTH_YEAR,
  MONTH_HISTORY,
  MY_NEXT_TIER,
  MY_TIER,
  MY_TIER_PROGRESS,
  PERSONAL_RECORDS,
  STAT_RANGE_LABELS,
  StatRange,
  YEAR_HP,
  buildScore,
  statsFor,
} from '../data/mockData';
import { Collapsible } from '../components/Collapsible';
import { RewardPicker } from '../components/RewardPicker';
import { LevelBackdrop } from '../components/LevelHeader';
import { TIERS, daysUntilTierReset } from '../data/tiers';
import { HEALTH, POINTS, POINT_ORDER } from '../data/points';
import { displayName } from '../data/identity';
import { ProfileStackParamList } from '../navigation/types';
import { WeightTrend } from '../components/WeightTrend';
import { IdealDayCard } from '../components/IdealDayCard';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>;

const RANGES: StatRange[] = ['month', 'year', 'all'];

/**
 * Profile — who you are, how you're doing, and what you've done.
 *
 * ── WHY THIS WAS REBUILT ────────────────────────────────────────────────
 *
 * The previous version wasn't designed, it accumulated: each new feature added
 * a section without anyone removing one. It ended up showing Health Points in
 * two separate places, badges in two separate places, and a streak card
 * duplicating what Today already says — eleven stacked sections with no
 * hierarchy, so nothing read as important.
 *
 * The rebuild borrows the shape the established health apps converged on,
 * because they converged on it for good reasons:
 *
 *   Identity        → who this is, at a glance (all of them)
 *   Progress        → one ladder, and how far up it (Fitbit, Garmin)
 *   Ranged stats    → month / year / all-time toggle (Strava — the profile
 *                     exists to answer "am I doing more than I used to", and
 *                     a lifetime number can't answer that)
 *   Personal bests  → Strava's trophy case, Garmin's records
 *   Trophy case     → earned badges, one place only
 *   History         → the long view
 *
 * The single most valuable addition is Personal Records, and the reason is
 * structural: on a geographic leaderboard most people are mid-pack most of the
 * time. A personal best is a competition you always win, so it keeps working
 * for the majority who will never see the podium.
 * ───────────────────────────────────────────────────────────────────────
 */

/** Matches Collapsible's 220ms so sibling slides stay in step with it. */
const LAYOUT = LinearTransition.duration(220);

/** Colour follows the clock; layout and type stay static. */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

export default function ProfileScreen({ navigation }: Props) {
  const c = useTheme();
  const styles = useStyles();
  const { profile } = useApp();
  const [range, setRange] = useState<StatRange>('month');

  const stats = statsFor(range);

  // Day / month / year, each against a target that means something for that
  // window: a full day, your best month so far, and the next tier.
  const todayScore = buildScore();
  const idealDay = MY_DAILY_TARGET.idealHealthPoints;
  const bestMonthHp = Math.max(...MONTH_HISTORY.map((m) => m.hp));
  const toNextTier = MY_NEXT_TIER ? MY_NEXT_TIER.minYearHp : YEAR_HP;

  const PROGRESS_BARS = [
    {
      label: 'Today',
      value: `${todayScore.total} / ${idealDay}`,
      sub: `${Math.max(0, idealDay - todayScore.total)} Health Points to a full day`,
      progress: todayScore.total / idealDay,
      color: c.health,
    },
    {
      label: 'This month',
      value: MONTH_HP.toLocaleString(),
      sub: `Your best month is ${bestMonthHp.toLocaleString()} HP`,
      progress: MONTH_HP / Math.max(1, bestMonthHp),
      color: c.electric,
    },
    {
      label: 'This year',
      value: YEAR_HP.toLocaleString(),
      sub: MY_NEXT_TIER
        ? `${(toNextTier - YEAR_HP).toLocaleString()} HP to ${MY_NEXT_TIER.icon} ${MY_NEXT_TIER.name}`
        : 'Top tier held',
      progress: MY_TIER_PROGRESS,
      color: MY_TIER.color,
    },
  ];

  const memberSince = new Date(LIFETIME_STATS.memberSince).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  return (
    <ScreenContainer backdrop={<LevelBackdrop />}>
      {/* ── IDENTITY ─────────────────────────────────────────────────────
          The nickname is the headline, not the real name — it's what every
          other surface in the app shows, so the profile has to agree. */}
      <View style={styles.header}>
        <Avatar emoji={profile?.avatar ?? '🏃'} size={60} />
        <View style={styles.headerText}>
          <Text style={styles.name}>{displayName(profile)}</Text>
          <Text style={styles.area}>{profile?.areaName}</Text>
          <Text style={styles.since}>Member since {memberSince}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.settingsButton}>
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* ── TIER PROGRESS ────────────────────────────────────────────────
          The only ladder in the app, so it gets the top slot and a real bar.
          Framed as distance-to-next rather than points-earned: "740 to Epic"
          is actionable, "9,840 this year" is trivia. */}
      <Card style={[styles.tierCard, { borderColor: MY_TIER.color + '55' }]}>
        <View style={styles.tierTop}>
          <Text style={styles.tierIcon}>{MY_TIER.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.tierName, { color: MY_TIER.color }]}>{MY_TIER.name}</Text>
            <Text style={styles.tierBlurb}>{MY_TIER.blurb}</Text>
          </View>
          <View style={styles.tierHpWrap}>
            <Text style={styles.tierHp}>{YEAR_HP.toLocaleString()}</Text>
            <Text style={styles.tierHpUnit}>HP this year</Text>
          </View>
        </View>

        <View style={styles.tierTrack}>
          <View
            style={[
              styles.tierFill,
              {
                width: `${Math.max(3, MY_TIER_PROGRESS * 100)}%`,
                backgroundColor: MY_TIER.color,
              },
            ]}
          />
        </View>

        <Text style={styles.tierNext}>
          {MY_NEXT_TIER
            ? `${(MY_NEXT_TIER.minYearHp - YEAR_HP).toLocaleString()} HP to ${MY_NEXT_TIER.icon} ${MY_NEXT_TIER.name} · ${daysUntilTierReset()} days left this year`
            : `Top tier held · resets in ${daysUntilTierReset()} days`}
        </Text>
      </Card>

      {/* ── STATS, WITH A RANGE ──────────────────────────────────────────
          Strava's most-used profile control. The delta is the point of it:
          a number alone says what you did, a delta says whether you're
          getting better, which is what someone opened this page to find out. */}
      <View style={styles.rangeRow}>
        {RANGES.map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.rangeChip, range === r && styles.rangeChipOn]}
            onPress={() => setRange(r)}
            activeOpacity={0.8}
          >
            <Text style={[styles.rangeText, range === r && styles.rangeTextOn]}>
              {STAT_RANGE_LABELS[r]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <StatBox label="Health Points" value={stats.hp.toLocaleString()} accent={c.health} />
        <StatBox label="Steps" value={compact(stats.steps)} />
        <StatBox label="Distance" value={`${stats.distanceKm.toLocaleString()} km`} />
        <StatBox label="Active days" value={String(stats.activeDays)} />
      </View>

      {/* Gains only, by design.

          A down month is nearly always a holiday, an illness, or a fortnight
          where work won — and this app does not report shortfalls back at
          people. So there is no down state here: not a red arrow, not a grey
          one, nothing at all. The comparison is per DAY (see monthMomentum),
          which is why the suffix says so — a pace figure sitting unlabelled
          next to a raw HP total would read as a claim about the total. */}
      {stats.deltaPct !== null && stats.deltaPct > 0 && (
        <Text style={styles.delta}>
          <Text style={{ color: c.primary }}>↑ {stats.deltaPct}%</Text> ahead of last{' '}
          {range === 'month' ? 'month' : 'year'}, per day
        </Text>
      )}

      {/* ── PERSONAL RECORDS ─────────────────────────────────────────────
          A record can only be beaten by you, which is why it keeps motivating
          people the leaderboard never rewards. Each carries its date, because
          a number with a date attached is a memory rather than a statistic. */}
      <SectionTitle>Personal records</SectionTitle>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.recordScroll}
      >
        {PERSONAL_RECORDS.map((r) => (
          <View key={r.key} style={styles.recordCard}>
            {r.isRecent && <Text style={styles.recordNew}>NEW</Text>}
            <Text style={styles.recordIcon}>{r.icon}</Text>
            <Text style={styles.recordValue}>{r.value}</Text>
            <Text style={styles.recordLabel} numberOfLines={2}>
              {r.label}
            </Text>
            <Text style={styles.recordWhen} numberOfLines={1}>
              {r.when}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Badges and Friends used to sit here as nav cards, with a strip of
          recently-earned badge chips under them. Both moved:
            · the full badge case is on Today, next to the day that earns it
            · friends and family are in the Clan tab, next to the people
          What's left on this screen is identity, progress and rewards — which
          is the question a profile is actually opened to answer. */}

      {/* ── PROGRESS ─────────────────────────────────────────────────────
          Three windows on the same question, and the pillar split underneath.

          The ranged stats above answer "what have I done"; this answers "how
          am I doing", which are different questions. Day / month / year rather
          than one number, because a good day inside a poor month and a poor day
          inside a good month both exist and both matter.

          Note what the year bar is NOT: a year-on-year comparison. This account
          began in January 2026, so there is no previous year to compare
          against — a YoY figure here would have to be invented. It measures the
          year against the next tier instead, which is the real target, and
          becomes a true YoY the moment a second year exists. */}
      <SectionTitle>Progress</SectionTitle>
      <Card>
        {PROGRESS_BARS.map((b) => (
          <View key={b.label} style={styles.progressRow}>
            <View style={styles.progressTop}>
              <Text style={styles.progressLabel}>{b.label}</Text>
              <Text style={[styles.progressValue, { color: b.color }]}>{b.value}</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.max(2, Math.min(1, b.progress) * 100)}%`, backgroundColor: b.color },
                ]}
              />
            </View>
            <Text style={styles.progressSub}>{b.sub}</Text>
          </View>
        ))}

        {/* Where the points came from, over the chosen range. Same three
            pillars the Today rings and the leaderboard use — one vocabulary. */}
        <View style={styles.pillarSplit}>
          {POINT_ORDER.map((k) => {
            const split = range === 'month' ? MY_HEALTH : MY_HEALTH_YEAR;
            const pct = split.total ? (split[k] / split.total) * 100 : 0;
            return (
              <View key={k} style={styles.pillarLine}>
                <Text style={styles.pillarName}>
                  {POINTS[k].icon} {POINTS[k].short}
                </Text>
                <View style={styles.pillarTrack}>
                  <View
                    style={[styles.pillarFill, { width: `${pct}%`, backgroundColor: POINTS[k].color }]}
                  />
                </View>
                <Text style={[styles.pillarNum, { color: POINTS[k].color }]}>
                  {split[k].toLocaleString()}
                </Text>
              </View>
            );
          })}
          <Text style={styles.pillarNote}>
            {range === 'all' ? 'Split shown for this year.' : `Split for ${range === 'month' ? 'this month' : 'this year'}.`}
          </Text>
        </View>
      </Card>

      {/* ── REWARD ───────────────────────────────────────────────────────
          Promoted out of a collapsible at the bottom of the screen.

          It was the last of three collapsed rows under "private tools", which
          put the one genuinely aspirational thing on the page below a weight
          log. It sits under records and progress now: you've seen what you've
          done and how you're going, and this is what it's for. */}
      <SectionTitle>Your reward</SectionTitle>
      <Card style={[styles.rewardCard, { borderColor: MY_TIER.color + '55' }]}>
        <RewardPicker />
      </Card>

      <SectionTitle>Month by month</SectionTitle>
      <Card style={{ padding: 0 }}>
        {MONTH_HISTORY.map((h, idx) => {
          const tier = TIERS.find((t) => t.key === h.tier)!;
          const max = Math.max(...MONTH_HISTORY.map((x) => x.hp));
          return (
            <View
              key={h.month}
              style={[styles.monthRow, idx !== MONTH_HISTORY.length - 1 && styles.monthRowBorder]}
            >
              <Text style={styles.monthLabel}>{h.label}</Text>
              <View style={styles.monthTrack}>
                <View
                  style={[
                    styles.monthFill,
                    { width: `${(h.hp / max) * 100}%`, backgroundColor: tier.color },
                  ]}
                />
              </View>
              <Text style={styles.monthHp}>
                {h.hp.toLocaleString()}
                {/* Faster per day than the month before. Months that didn't
                    improve carry no mark — there is no down arrow here. */}
                {h.improvedOnPrev ? <Text style={styles.improved}> ▲</Text> : null}
              </Text>
              <Text style={styles.monthTier}>
                {tier.icon}
                {h.reachedTier ? <Text style={styles.reached}> ↑</Text> : null}
              </Text>
            </View>
          );
        })}
      </Card>
      <Text style={styles.footnote}>
        ▲ marks a month that earned faster per day than the one before — the current month is
        still part-way through, so it's compared by pace, not total. ↑ marks the month you first
        reached that tier. Tiers reset each January; your lifetime total in the ledger never does.
      </Text>

      {/* ── PRIVATE TOOLS ────────────────────────────────────────────────
          Collapsed by default. These are references you consult occasionally,
          not status you check daily — and the body log in particular should
          take a deliberate tap to open rather than greeting you unprompted. */}
      <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
        <Collapsible icon="🎯" title="Your ideal day" accent={c.electric}>
          <IdealDayCard profile={profile} />
        </Collapsible>

        <Collapsible icon="⚖️" title="Body log" accent={c.mind}>
          <WeightTrend profile={profile} />
        </Collapsible>

      </View>

      {/* `layout` so this slides when a Collapsible above it expands.
          LayoutAnimation moved every sibling for free; Reanimated is opt-in. */}
      <Animated.Text layout={LAYOUT} style={styles.footnote}>
        {HEALTH.icon} Health Points are Heart + Mind + Soul. The month drives the leaderboard, the
        year drives your tier.
      </Animated.Text>
    </ScreenContainer>
  );
}

/** 4,218,300 → "4.2M". Long numbers in a small tile are unreadable. */
function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function StatBox({
  label,
  value,
  accent: accentProp,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  const c = useTheme();
  const styles = useStyles();
  const accent = accentProp ?? c.text;
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  headerText: { flex: 1, marginLeft: spacing.md },
  name: { ...typography.h2, color: colors.text },
  area: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  since: { ...typography.tiny, color: colors.textFaint, marginTop: 3, fontWeight: '400' },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: { fontSize: 18 },

  tierCard: { paddingVertical: spacing.lg },
  tierTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tierIcon: { fontSize: 30 },
  tierName: { ...typography.h3 },
  tierBlurb: { ...typography.tiny, color: colors.textFaint, marginTop: 2, fontWeight: '400' },
  tierHpWrap: { alignItems: 'flex-end' },
  tierHp: { ...typography.h3, color: colors.text },
  tierHpUnit: { ...typography.tiny, color: colors.textFaint, fontWeight: '400' },
  tierTrack: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginTop: spacing.lg,
  },
  tierFill: { height: '100%', borderRadius: radii.pill },
  tierNext: { ...typography.tiny, color: colors.textDim, marginTop: spacing.sm, fontWeight: '400' },

  rangeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  rangeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  rangeChipOn: { backgroundColor: colors.primary + '22', borderColor: colors.primary },
  rangeText: { ...typography.tiny, color: colors.textDim, fontWeight: '400' },
  rangeTextOn: { color: colors.primary, fontWeight: '700' },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  statBox: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: { ...typography.h2 },
  statLabel: { ...typography.tiny, color: colors.textDim, marginTop: 4, fontWeight: '400' },
  progressRow: { marginBottom: spacing.lg },
  progressTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  progressLabel: { ...typography.bodyBold, color: colors.text },
  progressValue: { ...typography.bodyBold },
  progressTrack: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  progressFill: { height: '100%', borderRadius: radii.pill },
  progressSub: { ...typography.tiny, color: colors.textFaint, marginTop: 4 },
  pillarSplit: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  pillarLine: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  pillarName: { ...typography.tiny, color: colors.textDim, width: 74 },
  pillarTrack: {
    flex: 1,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginHorizontal: spacing.sm,
  },
  pillarFill: { height: '100%', borderRadius: radii.pill },
  pillarNum: { ...typography.captionBold, width: 58, textAlign: 'right' },
  pillarNote: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  rewardCard: { borderWidth: 1 },
  delta: {
    ...typography.tiny,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: spacing.sm,
    fontWeight: '400',
  },

  recordScroll: { gap: spacing.sm, paddingRight: spacing.lg },
  recordCard: {
    width: 118,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  recordNew: {
    ...typography.tiny,
    color: colors.bg,
    backgroundColor: colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radii.sm,
    overflow: 'hidden',
    fontSize: 8,
    marginBottom: 4,
  },
  recordIcon: { fontSize: 20 },
  recordValue: { ...typography.h3, color: colors.text, marginTop: 4 },
  recordLabel: { ...typography.tiny, color: colors.textDim, marginTop: 2, fontWeight: '400', lineHeight: 14 },
  recordWhen: { ...typography.tiny, color: colors.textFaint, marginTop: 4, fontWeight: '400', fontSize: 10 },

  navRow: { gap: spacing.sm, marginTop: spacing.xl },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  navIcon: { fontSize: 20 },
  navLabel: { ...typography.bodyBold, color: colors.text },
  navSub: { ...typography.tiny, color: colors.textFaint, marginTop: 1, fontWeight: '400' },
  navChevron: { color: colors.textFaint, fontSize: 20 },

  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  badgeChip: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  badgeIcon: { fontSize: 24, marginBottom: 4 },
  badgeName: {
    ...typography.tiny,
    color: colors.textDim,
    textAlign: 'center',
    fontWeight: '400',
    lineHeight: 13,
  },

  monthRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm },
  monthRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  monthLabel: { ...typography.captionBold, color: colors.textDim, width: 30 },
  monthTrack: {
    flex: 1,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
  },
  monthFill: { height: '100%', borderRadius: radii.pill },
  monthHp: { ...typography.captionBold, color: colors.text, width: 48, textAlign: 'right' },
  monthTier: { fontSize: 14, width: 34, textAlign: 'right' },
  reached: { color: colors.primary, fontWeight: '900' },
  improved: { color: colors.primary, fontSize: 10 },

  footnote: {
    ...typography.tiny,
    color: colors.textFaint,
    marginTop: spacing.md,
    fontWeight: '400',
    lineHeight: 15,
  },
});
