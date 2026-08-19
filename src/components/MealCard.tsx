
import { StyleSheet, Text, View } from 'react-native';
import { Card, Pill } from './ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { MealPost } from '../types';


function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function MealCard({ meal }: { meal: MealPost }) {
  const c = useTheme();
  const styles = useStyles();
  const v = meal.verification;
  const rejected = v.verdict === 'rejected';
  const review = v.verdict === 'review';

  return (
    <Card style={[styles.card, rejected && styles.cardRejected]}>
      <View style={styles.row}>
        <View style={styles.thumb}>
          <Text style={styles.emoji}>{meal.emoji}</Text>
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={styles.titleRow}>
            <Text style={styles.label}>{meal.label}</Text>
            {v.verdict === 'verified' && <Pill label="✓ VERIFIED" color={c.primary} />}
            {review && <Pill label="IN REVIEW" color={c.accent} />}
            {rejected && <Pill label="NOT COUNTED" color={c.textDim} />}
          </View>
          <Text style={styles.time}>{fmtTime(meal.loggedAt)}</Text>

          <View style={styles.signals}>
            {v.inAppCapture && <Signal ok label="Shot in app" />}
            {v.deviceAttested && <Signal ok label="Device verified" />}
            {v.duplicateOfId && <Signal label="Duplicate photo" />}
            {v.c2paAiFlag && <Signal label="AI-generated" />}
          </View>

          {v.reason && <Text style={styles.reason}>{v.reason}</Text>}
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.points, rejected && styles.pointsMuted]}>
            {rejected ? '—' : `+${meal.points}`}
          </Text>
          {!rejected && <Text style={styles.pointsLabel}>pts</Text>}
        </View>
      </View>
    </Card>
  );
}

function Signal({ label, ok = false }: { label: string; ok?: boolean }) {
  const c = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.signal, ok ? styles.signalOk : styles.signalBad]}>
      <Text style={[styles.signalText, { color: ok ? c.primary : c.textDim }]}>
        {ok ? '✓' : '✕'} {label}
      </Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  card: {},
  cardRejected: { opacity: 0.7 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 26 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { ...typography.bodyBold, color: colors.text },
  time: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  signals: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: spacing.sm },
  signal: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  signalOk: { backgroundColor: colors.primary + '18' },
  signalBad: { backgroundColor: colors.neutral },
  signalText: { ...typography.tiny },
  reason: { ...typography.caption, color: colors.textDim, marginTop: spacing.sm },
  points: { ...typography.h3, color: colors.accent },
  pointsMuted: { color: colors.textFaint },
  pointsLabel: { ...typography.tiny, color: colors.textFaint },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
