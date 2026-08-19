
import { StyleSheet, Text, View } from 'react-native';
import { Card } from './ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette, pillarInk } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { POINTS, POINT_ORDER, HEALTH } from '../data/points';
import { AGE_BANDS, ageBandFor, ageFromBirthYear, dailyTargetFor } from '../data/ageTargets';
import { UserProfile } from '../types';
import { Fill, fillDelay } from './Fill';

/**
 * What a full day looks like for this person, and what each pillar is worth.
 *
 * The ideal day is always 100 Health Points, at every age. Age changes the
 * TARGET (how many steps, how much sleep), never what a good day is worth —
 * so this card can state a flat 100 without it being a lie for older users.
 *
 * Showing the breakdown here matters because the weights are otherwise
 * invisible: someone logging meals diligently and wondering why their score
 * barely moves deserves to see that Soul is 10 of 100 by design, not a bug.
 */

export function IdealDayCard({ profile }: { profile: UserProfile | null }) {
  const c = useTheme();
  const styles = useStyles();
  const age = profile?.birthYear ? ageFromBirthYear(profile.birthYear) : 30;
  const band = AGE_BANDS[ageBandFor(age)];
  const target = dailyTargetFor(age, profile?.heightCm, profile?.weightKg);

  const rows = [
    {
      key: 'heart' as const,
      target: `${target.steps.toLocaleString()} steps · ${target.activeMinutes} active min`,
      note:
        target.sessions === 1
          ? '1 workout is a full day at your age'
          : `${target.sessions} workouts is a full day at your age`,
    },
    {
      key: 'mind' as const,
      target: `Bed at a similar time · ${target.sleepHours[0]}–${target.sleepHours[1]}h typical`,
      note: 'Scored on consistency, never on hours. A short night never costs you points.',
    },
    {
      key: 'soul' as const,
      target: '2 meals photographed in the app',
      note: 'Small on purpose — a photo can’t be verified as strictly as a workout.',
    },
  ];

  return (
    <Card>
      <View style={styles.head}>
        <View>
          <Text style={styles.total}>
            {target.idealHealthPoints} <Text style={styles.totalUnit}>{HEALTH.icon} HP</Text>
          </Text>
          <Text style={styles.headSub}>a complete day, for you</Text>
        </View>
        <View style={styles.bandPip}>
          <Text style={styles.bandLabel}>{band.label}</Text>
        </View>
      </View>

      <Text style={styles.blurb}>{band.blurb}</Text>

      {POINT_ORDER.map((k, i) => {
        const meta = POINTS[k];
        const row = rows.find((r) => r.key === k)!;
        return (
          <View key={k} style={styles.row}>
            <View style={styles.rowHead}>
              <Text style={styles.rowName}>
                {meta.icon} {meta.name}
              </Text>
              <Text style={[styles.rowPts, { color: pillarInk(k, c) }]}>{meta.weightPct} pts</Text>
            </View>
            <View style={styles.track}>
              <Fill
                progress={meta.weightPct / 100}
                color={c[k]}
                style={styles.fill}
                delay={fillDelay(i)}
              />
            </View>
            <Text style={styles.rowTarget}>{row.target}</Text>
            <Text style={styles.rowNote}>{row.note}</Text>
          </View>
        );
      })}

      <Text style={styles.footer}>
        This is a full day, not a minimum. Hitting it earns you a full 100 points. Going further
        still earns — more movement never scores less — up to a daily cap that keeps one huge day
        from outweighing a month of showing up.
      </Text>
    </Card>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  total: { ...typography.h1, color: colors.text },
  totalUnit: { ...typography.caption, color: colors.textFaint },
  headSub: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  bandPip: {
    borderWidth: 1,
    borderColor: colors.electric,
    backgroundColor: colors.electric + '22',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  bandLabel: { ...typography.captionBold, color: colors.electric },
  blurb: { ...typography.caption, color: colors.textFaint, marginTop: spacing.sm },

  row: { marginTop: spacing.lg },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rowName: { ...typography.bodyBold, color: colors.text },
  rowPts: { ...typography.captionBold },
  track: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginTop: 6,
  },
  fill: { height: '100%', borderRadius: radii.pill },
  rowTarget: { ...typography.caption, color: colors.textDim, marginTop: 6 },
  rowNote: { ...typography.tiny, color: colors.textFaint, marginTop: 2, lineHeight: 15 },

  footer: {
    ...typography.caption,
    color: colors.textFaint,
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    lineHeight: 17,
  },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
