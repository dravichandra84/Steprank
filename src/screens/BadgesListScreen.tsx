import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { ScreenContainer } from '../components/ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import {
  Badge,
  BadgePillar,
  BadgeScope,
  BADGE_STATS,
  RARITY,
  RARITY_ORDER,
  badgesFor,
  pillarStats,
  scopeStats,
} from '../data/badges';
import { POINTS, POINT_ORDER } from '../data/points';
import { ProfileStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'BadgesList'>;

/**
 * The trophy case.
 *
 * ── WHY A GRID ────────────────────────────────────────────────────────────
 * This was a stack of full-width text rows, each with a name, a requirement,
 * a progress bar and a tappable expander. Dense, slow to scan, and it made 95
 * badges feel like a spreadsheet.
 *
 * Apple Fitness, Fitbit and Nike Run Club all landed on the same answer: a
 * grid of circular medals. It works because the medal is the recognisable
 * object — you find a badge by its shape and colour, not by reading its
 * label — and because a grid shows roughly four times as many per screen, so
 * the size of the collection reads as an achievement rather than a chore.
 *
 * Detail moves to its own screen (Apple's model) instead of an inline
 * expander, which is what makes room for the how-to steps people actually
 * need.
 *
 * The rookie tier is intentionally the fullest grid in the app. A new user
 * opening this should see a wall of things already within reach.
 * ──────────────────────────────────────────────────────────────────────────
 */

/** 180ms, matching the old config. No `.easing()` — see Collapsible.tsx. */
const LAYOUT = LinearTransition.duration(180);
const FADE_IN = FadeIn.duration(180);

/** Colour follows the clock; layout and type stay static. */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

export default function BadgesListScreen({ navigation }: Props) {
  const c = useTheme();
  const styles = useStyles();
  const [scope, setScope] = useState<BadgeScope>('individual');
  /**
   * `entering` fires on first mount too, which would fade in ~95 medals at once
   * when the screen opens. Reanimated's own `skipEntering` escape hatch is not
   * supported on web, so gate it on "the user has actually touched a filter".
   */
  const [animate, setAnimate] = useState(false);
  const [pillar, setPillar] = useState<BadgePillar | undefined>(undefined);
  const stats = scopeStats(scope);


  return (
    <ScreenContainer>
      {/* ── SUMMARY ──────────────────────────────────────────────────────
          One number, big. Fitbit and Apple both lead with the count rather
          than a list, because "18 of 95" is the thing you came to check. */}
      <View style={styles.summary}>
        <Text style={styles.summaryBig}>
          {BADGE_STATS.earned}
          <Text style={styles.summaryOf}> of {BADGE_STATS.total}</Text>
        </Text>
        <Text style={styles.summaryLabel}>BADGES EARNED</Text>
        <View style={styles.summaryTrack}>
          <View
            style={[
              styles.summaryFill,
              { width: `${(BADGE_STATS.earned / BADGE_STATS.total) * 100}%` },
            ]}
          />
        </View>

        {BADGE_STATS.next && (
          <TouchableOpacity
            style={styles.nextUp}
            onPress={() => navigation.navigate('BadgeDetail', { badgeId: BADGE_STATS.next.id })}
            activeOpacity={0.8}
          >
            <Text style={styles.nextUpIcon}>{BADGE_STATS.next.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextUpLabel}>CLOSEST TO UNLOCKING</Text>
              <Text style={styles.nextUpName}>{BADGE_STATS.next.name}</Text>
            </View>
            <Text style={styles.nextUpChevron}>›</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── SCOPE ───────────────────────────────────────────────────────── */}
      <View style={styles.switcher}>
        {(['individual', 'community'] as BadgeScope[]).map((s) => {
          const on = s === scope;
          const st = scopeStats(s);
          return (
            <TouchableOpacity
              key={s}
              style={[styles.switchTab, on && styles.switchTabOn]}
              onPress={() => {
                setAnimate(true);
                setScope(s);
              }}
              activeOpacity={0.85}
            >
              <Text style={[styles.switchText, on && styles.switchTextOn]}>
                {s === 'individual' ? 'On your own' : 'With others'}
              </Text>
              <Text style={[styles.switchCount, on && { color: c.bg }]}>
                {st.earned}/{st.total}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.scopeHint}>
        {scope === 'individual'
          ? `${stats.total - stats.earned} left to unlock on your own`
          : `${stats.total - stats.earned} left — these need other people`}
      </Text>

      {/* ── PILLAR FILTER ───────────────────────────────────────────────── */}
      <View style={styles.pillarRow}>
        <Chip
          active={pillar === undefined}
          onPress={() => {
            setAnimate(true);
            setPillar(undefined);
          }}
          label="All"
        />
        {POINT_ORDER.map((k) => {
          const meta = POINTS[k];
          const st = pillarStats(k);
          return (
            <Chip
              key={k}
              active={pillar === k}
              onPress={() => {
                setAnimate(true);
                setPillar(pillar === k ? undefined : k);
              }}
              label={`${meta.icon} ${st.earned}/${st.total}`}
              color={meta.color}
            />
          );
        })}
      </View>

      {RARITY_ORDER.map((r) => (
        <RaritySection
          key={r}
          scope={scope}
          rarity={r}
          pillar={pillar}
          animate={animate}
          onOpen={(id) => navigation.navigate('BadgeDetail', { badgeId: id })}
        />
      ))}
    </ScreenContainer>
  );
}

function RaritySection({
  scope,
  rarity,
  pillar,
  animate,
  onOpen,
}: {
  scope: BadgeScope;
  rarity: (typeof RARITY_ORDER)[number];
  pillar?: BadgePillar;
  animate: boolean;
  onOpen: (id: string) => void;
}) {
  const styles = useStyles();
  const meta = RARITY[rarity];
  const list = badgesFor(scope, rarity, pillar);
  if (list.length === 0) return null;

  const earned = list.filter((b) => b.earned).length;

  return (
    <Animated.View style={styles.section} layout={LAYOUT} entering={animate ? FADE_IN : undefined}>
      <View style={styles.sectionHead}>
        <View style={[styles.dot, { backgroundColor: meta.color }]} />
        <Text style={[styles.rarityLabel, { color: meta.color }]}>{meta.label}</Text>
        <Text style={styles.rarityTag} numberOfLines={1}>
          {meta.tagline}
        </Text>
        <Text style={styles.sectionCount}>
          {earned}/{list.length}
        </Text>
      </View>

      <View style={styles.grid}>
        {list.map((b) => (
          <Medal key={b.id} badge={b} color={meta.color} onPress={() => onOpen(b.id)} />
        ))}
      </View>
    </Animated.View>
  );
}

/**
 * One medal. Locked badges stay visible but desaturated — hiding them removes
 * the reason to keep going, which is the opposite of what a trophy case is for.
 */
function Medal({ badge, color, onPress }: { badge: Badge; color: string; onPress: () => void }) {
  const c = useTheme();
  const styles = useStyles();
  const pct = Math.min(1, badge.progress / badge.target);
  const started = !badge.earned && badge.progress > 0;

  return (
    <TouchableOpacity style={styles.medalCell} onPress={onPress} activeOpacity={0.75}>
      <View
        style={[
          styles.medal,
          badge.earned
            ? { borderColor: color, backgroundColor: color + '1F' }
            : { borderColor: c.border, backgroundColor: c.surface },
        ]}
      >
        <Text style={[styles.medalIcon, !badge.earned && styles.medalIconLocked]}>{badge.icon}</Text>
      </View>

      <Text style={[styles.medalName, !badge.earned && { color: c.textDim }]} numberOfLines={2}>
        {badge.name}
      </Text>

      {/* Every badge gets a bar, so the grid reads as one consistent scale.
          Earned = full and coloured; untouched = an empty track rather than a
          missing one, which keeps the rows aligned and still shows the shape
          of what's left. */}
      <View style={styles.miniTrack}>
        <View
          style={[
            styles.miniFill,
            {
              width: badge.earned ? '100%' : `${pct * 100}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>
      <Text style={[styles.medalMeta, badge.earned && { color }]}>
        {badge.earned
          ? '✓ earned'
          : started
          ? `${badge.progress.toLocaleString()}/${badge.target.toLocaleString()}`
          : `${badge.heldByPct}% have it`}
      </Text>
    </TouchableOpacity>
  );
}

function Chip({
  label,
  active,
  onPress,
  color: colorProp,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  color?: string;
}) {
  const c = useTheme();
  const styles = useStyles();
  const color = colorProp ?? c.textDim;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.chip, active && { borderColor: color, backgroundColor: color + '1F' }]}
    >
      <Text style={[styles.chipText, active && { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  summary: { alignItems: 'center', paddingTop: spacing.sm, paddingBottom: spacing.lg },
  summaryBig: { ...typography.display, color: colors.text },
  summaryOf: { ...typography.h3, color: colors.textFaint },
  summaryLabel: { ...typography.label, color: colors.textFaint, marginTop: 2 },
  summaryTrack: {
    height: 6,
    width: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginTop: spacing.md,
  },
  summaryFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.primary },

  nextUp: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.lg,
    width: '100%',
    gap: spacing.md,
  },
  nextUpIcon: { fontSize: 24 },
  nextUpLabel: { ...typography.label, color: colors.textFaint },
  nextUpName: { ...typography.bodyBold, color: colors.text, marginTop: 2 },
  nextUpChevron: { ...typography.h3, color: colors.textFaint },

  switcher: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  switchTabOn: { backgroundColor: colors.primary },
  switchText: { ...typography.captionBold, color: colors.textDim },
  switchTextOn: { color: colors.bg },
  switchCount: { ...typography.tiny, color: colors.textFaint, marginTop: 1 },

  scopeHint: {
    ...typography.caption,
    color: colors.textDim,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  pillarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { ...typography.captionBold, color: colors.textDim },

  section: { marginTop: spacing.xl },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
  rarityLabel: { ...typography.label },
  rarityTag: { ...typography.caption, color: colors.textFaint, marginLeft: spacing.sm, flex: 1 },
  sectionCount: { ...typography.captionBold, color: colors.textDim },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  medalCell: {
    width: '33.33%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
  },
  medal: {
    width: 62,
    height: 62,
    borderRadius: radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalIcon: { fontSize: 27 },
  medalIconLocked: { opacity: 0.3 },
  medalName: {
    ...typography.tiny,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.sm,
    minHeight: 26,
  },
  medalMeta: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  miniTrack: {
    height: 3,
    width: '70%',
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginTop: 6,
  },
  miniFill: { height: '100%', borderRadius: radii.pill },
});
