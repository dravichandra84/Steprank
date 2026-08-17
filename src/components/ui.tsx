import React, { useMemo } from 'react';
import { StyleSheet, StyleProp, Text, View, ViewStyle, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Fill, useFillProgress } from './Fill';

/**
 * Colour comes from the active palette; layout and type stay static.
 * `StyleSheet.create` runs once at import, so anything that changes with the
 * clock has to be built per-render and memoised on the palette.
 */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

export function ScreenContainer({
  children,
  scroll = true,
  backdrop,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  /** Rendered behind the content, full-bleed — used for the level tint. */
  backdrop?: React.ReactNode;
}) {
  const styles = useStyles();
  const inner = <View style={styles.screenPad}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {backdrop}
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }} showsVerticalScrollIndicator={false}>
          {inner}
        </ScrollView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function ProgressBar({
  progress,
  color,
  delay = 0,
}: {
  progress: number;
  color?: string;
  /** Stagger within a list. See fillDelay(). */
  delay?: number;
}) {
  const c = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.progressTrack}>
      <Fill progress={progress} color={color ?? c.primary} style={styles.progressFill} delay={delay} />
    </View>
  );
}

export function Avatar({ emoji, size = 40 }: { emoji: string; size?: number }) {
  const styles = useStyles();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segmented}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[styles.segmentItem, active && styles.segmentItemActive]}
            onPress={() => onChange(opt.value)}
          >
            <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Pill({ label, color, tone = 'solid' }: { label: string; color?: string; tone?: 'solid' | 'outline' }) {
  const c = useTheme();
  const styles = useStyles();
  const tint = color ?? c.primary;
  return (
    <View
      style={[
        styles.pill,
        tone === 'solid' ? { backgroundColor: tint + '26' } : { borderWidth: 1, borderColor: tint },
      ]}
    >
      <Text style={[styles.pillText, { color: tint }]}>{label}</Text>
    </View>
  );
}

/**
 * Circular progress ring, built without react-native-svg.
 *
 * Technique: two half-width clipping containers each hold a full circle whose
 * border colours form a semicircle. Rotating each semicircle inside its clip
 * reveals 0-180deg on the right, then 180-360deg on the left. The +/-135 offsets
 * account for RN rendering border arcs starting at the 10:30 position, not 12:00.
 */
export function ProgressRing({
  size = 210,
  strokeWidth = 16,
  progress,
  color,
  trackColor,
  children,
  delay = 0,
}: {
  size?: number;
  strokeWidth?: number;
  progress: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
  delay?: number;
}) {
  const c = useTheme();
  const ringColor = color ?? c.primary;
  const track = trackColor ?? c.neutral;
  const half = size / 2;

  // The ring is drawn as two rotated half-circles rather than an SVG arc, so
  // "filling" it means animating those two rotations off one shared value.
  // The second half is mounted unconditionally and simply sits at its start
  // angle while the first half sweeps — mounting it partway through, as the
  // static version did with `angle > 180`, would pop it into existence
  // mid-animation.
  const p = useFillProgress(progress, delay);

  const ringBase: ViewStyle = {
    position: 'absolute',
    width: size,
    height: size,
    borderRadius: half,
    borderWidth: strokeWidth,
  };

  const firstHalf = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.min(p.value * 360, 180) - 135}deg` }],
  }));

  const secondHalf = useAnimatedStyle(() => {
    const angle = p.value * 360;
    return {
      opacity: angle > 180 ? 1 : 0,
      transform: [{ rotate: `${Math.max(angle, 180) - 315}deg` }],
    };
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[ringBase, { borderColor: track }]} />

      <View style={{ position: 'absolute', right: 0, top: 0, width: half, height: size, overflow: 'hidden' }}>
        <Animated.View
          style={[
            ringBase,
            {
              right: 0,
              borderTopColor: ringColor,
              borderRightColor: ringColor,
              borderBottomColor: 'transparent',
              borderLeftColor: 'transparent',
            },
            firstHalf,
          ]}
        />
      </View>

      <View style={{ position: 'absolute', left: 0, top: 0, width: half, height: size, overflow: 'hidden' }}>
        <Animated.View
          style={[
            ringBase,
            {
              left: 0,
              borderBottomColor: ringColor,
              borderLeftColor: ringColor,
              borderTopColor: 'transparent',
              borderRightColor: 'transparent',
            },
            secondHalf,
          ]}
        />
      </View>

      <View style={{ alignItems: 'center' }}>{children}</View>
    </View>
  );
}

/** Compact metric tile: label, big value, optional icon and sub-line. */
export function StatTile({
  label,
  value,
  sub,
  icon,
  accent,
  style,
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: string;
  accent?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const styles = useStyles();
  return (
    <Card style={[styles.statTile, style]}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statValueRow}>
        <Text style={[styles.statValue, { color: accent ?? c.text }]}>{value}</Text>
        {icon ? <Text style={styles.statIcon}>{icon}</Text> : null}
      </View>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </Card>
  );
}

/** Labelled divider used to mark promotion / demotion zones in a list. */
export function ZoneDivider({ label, color }: { label: string; color: string }) {
  const styles = useStyles();
  return (
    <View style={styles.zoneDivider}>
      <View style={[styles.zoneLine, { backgroundColor: color }]} />
      <Text style={[styles.zoneLabel, { color }]}>{label}</Text>
      <View style={[styles.zoneLine, { backgroundColor: color }]} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  screenPad: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  progressTrack: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  avatar: {
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  segmentItemActive: {
    backgroundColor: colors.primary,
  },
  segmentLabel: {
    ...typography.captionBold,
    color: colors.textDim,
  },
  segmentLabelActive: {
    color: colors.bg,
  },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  pillText: {
    ...typography.tiny,
  },
  statTile: { flex: 1, paddingVertical: spacing.md },
  statLabel: { ...typography.tiny, color: colors.textDim, textTransform: 'uppercase', letterSpacing: 0.6 },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  statValue: { ...typography.h2 },
  statIcon: { fontSize: 18 },
  statSub: { ...typography.tiny, color: colors.textFaint, marginTop: 3 },
  zoneDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  zoneLine: { flex: 1, height: 1, opacity: 0.35 },
  zoneLabel: { ...typography.tiny, letterSpacing: 0.8 },
  });
