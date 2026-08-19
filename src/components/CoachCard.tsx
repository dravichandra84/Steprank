
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Card } from './ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { Nudge } from '../data/coach';

/**
 * One coach nudge, or nothing.
 *
 * Deliberately quiet: a normal `Card`, one line of text, and a dismiss. It is
 * NOT a second hero — Today already leads with the points ring, and docs/SPEC.md
 * allows one number per screen. This card carries no number of its own beyond
 * whatever the sentence needs.
 *
 * Colour comes from `useTheme()`, never from `POINTS.*.color`. Those are
 * hardcoded night-palette hex (#FF3D71 and friends) and fail contrast badly on
 * the daylight palette — the exact trap the themed palettes exist to avoid.
 */

/**
 * A rest suggestion gets the calm accent rather than the primary one.
 * "Stop for a day" shouldn't wear the same colour as "go and move".
 */
function accentFor(kind: Nudge['kind'], c: Palette): string {
  if (kind === 'rest') return c.mind;
  // Heat, rain and a storm share the warning accent with a banked freeze day:
  // both are "here is a condition", not "here is a thing to chase".
  if (kind === 'streak_save' || kind === 'conditions') return c.accent;
  if (kind === 'celebrate') return c.primary;
  return c.health;
}

export function CoachCard({ nudge, onDismiss }: { nudge: Nudge; onDismiss: () => void }) {
  const c = useTheme();
  const styles = useStyles();
  const accent = accentFor(nudge.kind, c);

  return (
    <Card style={[styles.card, { borderColor: accent + '55' }]}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: accent + '1F' }]}>
          <Text style={styles.icon}>{nudge.icon}</Text>
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          {/* The eyebrow is NOT tinted with the accent.
              On the daylight palette the accents measure 3.2-3.7:1 against the
              surface — fine for a border or an icon wash, below WCAG AA for
              small text, and this label is small AND bold. The accent still
              carries the nudge's kind through the icon chip and the card
              border, which is enough; it doesn't need to carry the word too. */}
          <Text style={styles.eyebrow}>COACH</Text>
          <Text style={styles.text}>{nudge.text}</Text>
        </View>
      </View>

      {/* Dismissable on purpose. Advice you can't wave away is nagging, and
          the coach is explicitly not that. */}
      <TouchableOpacity onPress={onDismiss} style={styles.dismiss} activeOpacity={0.7}>
        <Text style={styles.dismissText}>Got it</Text>
      </TouchableOpacity>
    </Card>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    card: { borderWidth: 1 },
    row: { flexDirection: 'row', alignItems: 'flex-start' },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    icon: { fontSize: 20 },
    eyebrow: { ...typography.tiny, color: colors.textDim, letterSpacing: 1.2, fontWeight: '800' },
    text: { ...typography.body, color: colors.text, marginTop: 2 },
    dismiss: { alignSelf: 'flex-end', marginTop: spacing.sm, paddingVertical: spacing.xs },
    dismissText: { ...typography.captionBold, color: colors.textDim },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
