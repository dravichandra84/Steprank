import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Card } from './ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { useApp } from '../context/AppContext';
import { FillColumn, fillDelay } from './Fill';
import { bmiFor } from '../data/ageTargets';
import { UserProfile } from '../types';

/**
 * Private body log — weight over time, height, and BMI.
 *
 * ── WHAT IS AND ISN'T SHOWN, AND WHY ───────────────────────────────────
 *
 * This data is visible ONLY to the person it belongs to. It never appears on
 * a leaderboard, a clan roster, a badge, or any shared view, and no other user
 * can reach it. The algorithm reads height and weight to size a fair daily
 * target (see effortMultiplier in ageTargets.ts) — that's the only other use.
 *
 * The BMI number is shown, because a person is entitled to their own
 * measurements. What is deliberately NOT shown is a **category or verdict** —
 * no "overweight", no colour-coded zone, no goal weight, no "you should lose
 * X". Systematic reviews link diet and fitness tracking apps to disordered
 * eating and body-image harm, and the mechanism implicated is exactly that
 * evaluative feedback loop sitting next to gamified scoring. A trend line the
 * user reads themselves is information; a verdict from the app is judgment.
 *
 * The chart shows change over time rather than distance from a target, for the
 * same reason: it answers "which way am I going" without implying where a
 * person ought to end up.
 * ───────────────────────────────────────────────────────────────────────
 */


export function WeightTrend({ profile }: { profile: UserProfile | null }) {
  const c = useTheme();
  const styles = useStyles();
  const { updateProfile } = useApp();
  const [entry, setEntry] = useState('');

  const log = profile?.weightLog ?? [];
  const heightCm = profile?.heightCm;
  const latest = log[log.length - 1]?.kg ?? profile?.weightKg;
  const bmi = heightCm && latest ? bmiFor(heightCm, latest) : null;

  const change = log.length > 1 ? log[log.length - 1].kg - log[0].kg : 0;

  const addWeight = () => {
    const kg = parseFloat(entry.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(kg) || kg < 20 || kg > 300) {
      setEntry('');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const next = [...log.filter((e) => e.date !== today), { date: today, kg }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    updateProfile({ weightLog: next, weightKg: kg });
    setEntry('');
  };

  // Chart bounds with a little padding, so a flat line doesn't sit on the floor.
  const values = log.map((e) => e.kg);
  const min = values.length ? Math.min(...values) - 1 : 0;
  const max = values.length ? Math.max(...values) + 1 : 1;
  const span = max - min || 1;

  return (
    <Card>
      <View style={styles.privacyRow}>
        <Text style={styles.privacyIcon}>🔒</Text>
        <Text style={styles.privacyText}>
          Only you can see this. It never appears on a leaderboard or in your clan.
        </Text>
      </View>

      {log.length > 1 ? (
        <>
          <View style={styles.chart}>
            {log.map((e, i) => {
              const h = ((e.kg - min) / span) * 100;
              const isLast = i === log.length - 1;
              return (
                <View key={e.date} style={styles.barCol}>
                  <View style={styles.barTrack}>
                    <FillColumn
                      progress={h / 100}
                      color={isLast ? c.primary : c.primaryDim}
                      style={styles.bar}
                      minPct={6}
                      delay={fillDelay(i)}
                    />
                  </View>
                  <Text style={styles.barLabel}>{e.date.slice(5, 7)}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.statRow}>
            <Stat label="Now" value={`${latest?.toFixed(1)} kg`} />
            <Stat
              label={`Since ${log[0].date.slice(0, 7)}`}
              value={`${change > 0 ? '+' : ''}${change.toFixed(1)} kg`}
            />
            {heightCm && <Stat label="Height" value={`${heightCm} cm`} />}
            {bmi && <Stat label="BMI" value={bmi.toFixed(1)} />}
          </View>
        </>
      ) : (
        <Text style={styles.empty}>
          Add a couple of readings and a trend line will appear here.
        </Text>
      )}

      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="Today's weight (kg)"
          placeholderTextColor={c.textFaint}
          value={entry}
          onChangeText={setEntry}
          keyboardType="decimal-pad"
          onSubmitEditing={addWeight}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addBtn} onPress={addWeight}>
          <Text style={styles.addBtnText}>Log</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.note}>
        Used to keep scoring fair — carrying more weight is more work for the same distance, so
        it adjusts your step target. It never changes how many points a good day is worth.
      </Text>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  privacyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  privacyIcon: { fontSize: 14 },
  privacyText: { ...typography.caption, color: colors.textDim, flex: 1 },

  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: spacing.xs },
  barCol: { flex: 1, alignItems: 'center' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: radii.sm },
  barLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 4 },

  statRow: { flexDirection: 'row', marginTop: spacing.md, gap: spacing.sm },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { ...typography.bodyBold, color: colors.text },
  statLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2, textAlign: 'center' },

  empty: { ...typography.caption, color: colors.textFaint, paddingVertical: spacing.lg, textAlign: 'center' },

  addRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    ...typography.body,
  },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  addBtnText: { ...typography.bodyBold, color: colors.bg },
  note: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
