
import { MY_NEXT_TIER, MY_TIER, MY_TIER_PROGRESS, YEAR_HP } from '../data/mockData';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { Tier, daysUntilTierReset, ladderColor, ladderGlow } from '../data/tiers';
import { Fill } from './Fill';

/**
 * Full-bleed backdrop tinted by the user's tier.
 *
 * The colour shift is the reward for climbing — the whole app visibly changes
 * with your tier, which is a stronger pull than a number going up.
 *
 * The tier's stored `glow` pair is dark-anchored, so on the daylight palette it
 * is mixed the other way: a faint wash of the tier colour over the light
 * background instead of a dark gradient. Painting the dark glow under a light
 * palette made body text dark-on-dark and unreadable, which is exactly the trap
 * a themed backdrop invites.
 */

export function LevelBackdrop({ tier = MY_TIER }: { tier?: Tier }) {
  const c = useTheme();
  // One expression for both grounds: the tier's own colour at low alpha over
  // whatever `bg` currently is. The dark branch used to read a hardcoded `glow`
  // that always ended in the retired #0A0A12.
  const pair = ladderGlow(tier.key, c);

  return (
    <LinearGradient
      colors={pair}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
}

/** Tier chip + progress to the next tier. The identity element of the app. */
export function LevelHeader() {
  const c = useTheme();
  const styles = useStyles();
  const lvl = MY_TIER;
  const lvlColor = ladderColor(lvl.key, c);
  const next = MY_NEXT_TIER;

  return (
    <LinearGradient
      colors={[lvlColor + '33', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.wrap, { borderColor: lvlColor + '55' }]}
    >
      <View style={styles.row}>
        <View style={[styles.badge, { backgroundColor: lvlColor + '26', borderColor: lvlColor }]}>
          <Text style={styles.badgeIcon}>{lvl.icon}</Text>
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text style={[styles.levelName, { color: lvlColor }]}>{lvl.name.toUpperCase()}</Text>
          <Text style={styles.xp}>{YEAR_HP.toLocaleString()} HP this year</Text>
        </View>

        {next && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.toNext}>{(next.minYearHp - YEAR_HP).toLocaleString()}</Text>
            <Text style={styles.toNextLabel}>to {next.name}</Text>
          </View>
        )}
      </View>

      <View style={styles.track}>
        <Fill progress={MY_TIER_PROGRESS} color={lvlColor} style={styles.fill} minPct={3} />
      </View>

      {/* Tiers run on Health Points earned this calendar year. Saying when it
          rolls over keeps the exclusivity of Mythic honest — it means "in
          great shape this year", not "signed up early". */}
      <Text style={styles.reset}>Tier resets in {daysUntilTierReset()} days</Text>
    </LinearGradient>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  wrap: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIcon: { fontSize: 24 },
  badgeNum: { ...typography.captionBold, marginTop: -2 },
  levelName: { ...typography.h3, letterSpacing: 1 },
  xp: { ...typography.tiny, color: colors.textDim, marginTop: 2 },
  toNext: { ...typography.bodyBold, color: colors.text },
  toNextLabel: { ...typography.tiny, color: colors.textFaint },
  track: {
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.primary + '1A',
    overflow: 'hidden',
    marginTop: spacing.md,
  },
  fill: { height: '100%', borderRadius: radii.pill },
  reset: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.sm },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
