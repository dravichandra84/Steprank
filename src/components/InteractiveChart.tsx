import { useMemo, useState } from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, { LinearTransition, useAnimatedStyle } from 'react-native-reanimated';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { fillDelay, useFillProgress } from './Fill';

export type ChartScale = 'day' | 'week' | 'month';

export interface ChartPoint {
  label: string;
  value: number;
  /** Portion of the value attributable to a recorded session. */
  accentValue?: number;
  /** Shown in the detail strip when the bar is selected. */
  detail?: string;
}

const SCALES: { label: string; value: ChartScale }[] = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
];

/**
 * Bar chart you can drill into.
 *
 * Two interactions, both discoverable without instruction:
 *   - tap a scale chip to switch day / week / month
 *   - tap a bar to select it; the detail strip above updates
 *
 * Selection replaces the usual wall of summary numbers — the screen shows one
 * number at a time, and the user chooses which.
 */

/** 180ms, matching the old config. No `.easing()` — see Collapsible.tsx. */
const BAR_LAYOUT = LinearTransition.duration(180);


/**
 * One column. Grows from the axis when the screen opens, same timing as every
 * other bar in the app — see components/Fill.tsx.
 */
function ChartBar({
  height,
  accentHeight,
  color,
  accentColor,
  dimmed,
  delay,
  style,
  accentStyle,
}: {
  height: number;
  accentHeight: number;
  color: string;
  accentColor: string;
  dimmed: boolean;
  delay: number;
  style: StyleProp<ViewStyle>;
  accentStyle: StyleProp<ViewStyle>;
}) {
  const grow = useFillProgress(1, delay);
  const barStyle = useAnimatedStyle(() => ({ height: height * grow.value }));
  const accent = useAnimatedStyle(() => ({ height: accentHeight * grow.value }));

  return (
    <Animated.View
      layout={BAR_LAYOUT}
      style={[style, { backgroundColor: color, opacity: dimmed ? 0.32 : 1 }, barStyle]}
    >
      {accentHeight > 0 && (
        <Animated.View style={[accentStyle, { backgroundColor: accentColor }, accent]} />
      )}
    </Animated.View>
  );
}

export function InteractiveChart({
  data,
  color: colorProp,
  accentColor,
  scale,
  onScaleChange,
  unit = '',
  height = 140,
  headline,
}: {
  data: Record<ChartScale, ChartPoint[]>;
  color?: string;
  accentColor?: string;
  scale: ChartScale;
  onScaleChange: (s: ChartScale) => void;
  unit?: string;
  height?: number;
  /**
   * Overrides the big number when no bar is selected.
   *
   * The default is an average per bar, which is the right summary for steps.
   * It is the wrong one for a 24-hour sleep view — "average minutes asleep per
   * hour of the day" is a number nobody wants. Sleep passes a total instead.
   */
  headline?: (scale: ChartScale) => { value: string; label: string };
}) {
  const c = useTheme();
  const styles = useStyles();
  const color = colorProp ?? c.move;
  const points = data[scale];
  const [selected, setSelected] = useState<number | null>(null);

  const max = useMemo(() => Math.max(...points.map((p) => p.value), 1), [points]);
  const total = useMemo(() => points.reduce((s, p) => s + p.value, 0), [points]);
  const avg = Math.round(total / Math.max(1, points.filter((p) => p.value > 0).length));

  const active = selected !== null ? points[selected] : null;
  const override = headline?.(scale);

  const pickScale = (s: ChartScale) => {
    setSelected(null);
    onScaleChange(s);
  };

  return (
    <View>
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.bigValue, { color }]}>
            {active ? active.value.toLocaleString() : override ? override.value : avg.toLocaleString()}
            {(active || !override) && <Text style={styles.unit}> {unit}</Text>}
          </Text>
          <Text style={styles.bigLabel}>
            {active
              ? active.detail ?? active.label
              : override
              ? override.label
              : `average per ${scaleNoun(scale)}`}
          </Text>
        </View>

        <View style={styles.scaleRow}>
          {SCALES.map((s) => (
            <TouchableOpacity
              key={s.value}
              onPress={() => pickScale(s.value)}
              style={[styles.scaleChip, scale === s.value && { backgroundColor: color }]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.scaleText,
                  scale === s.value && { color: c.bg },
                ]}
              >
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.chart, { height }]}>
        {points.map((p, i) => {
          const h = Math.max(4, (p.value / max) * height);
          const accentH = p.accentValue ? Math.max(3, (p.accentValue / max) * height) : 0;
          const isSel = selected === i;
          return (
            <TouchableOpacity
              key={i}
              style={styles.barSlot}
              activeOpacity={0.7}
              onPress={() => setSelected(isSel ? null : i)}
            >
              {/* Heights here are absolute pixels rather than a percentage of
                  a track, so the column grows via ChartBar's own shared value.
                  `layout` still handles the re-flow when the scale changes. */}
              <ChartBar
                height={h}
                accentHeight={accentH}
                color={p.value === 0 ? c.neutral : color}
                accentColor={accentColor ?? c.sweat}
                dimmed={selected !== null && !isSel}
                delay={fillDelay(i)}
                style={styles.bar}
                accentStyle={styles.barAccent}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.axis}>
        {points.map((p, i) => (
          <Text
            key={i}
            style={[styles.axisLabel, selected === i && { color: c.text }]}
            numberOfLines={1}
          >
            {points.length > 12 && i % 3 !== 0 ? '' : p.label}
          </Text>
        ))}
      </View>

      <Text style={styles.hint}>
        {active ? 'Tap again to clear' : 'Tap a bar for that ' + scaleNoun(scale)}
      </Text>
    </View>
  );
}

function scaleNoun(s: ChartScale) {
  return s === 'day' ? 'hour' : s === 'week' ? 'day' : 'day';
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.lg },
  bigValue: { ...typography.h1 },
  unit: { ...typography.caption, color: colors.textDim },
  bigLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },

  scaleRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.pill,
    padding: 3,
    gap: 2,
  },
  scaleChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  scaleText: { ...typography.tiny, color: colors.textDim },

  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  barSlot: { flex: 1, justifyContent: 'flex-end' },
  bar: { borderRadius: 4, overflow: 'hidden', justifyContent: 'flex-start' },
  barAccent: { width: '100%', borderRadius: 4 },

  axis: { flexDirection: 'row', gap: 3, marginTop: spacing.sm },
  axisLabel: { ...typography.tiny, color: colors.textFaint, flex: 1, textAlign: 'center', fontSize: 9 },

  hint: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md, textAlign: 'center' },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
