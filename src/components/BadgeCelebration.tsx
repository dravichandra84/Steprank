import { useEffect } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { Badge, RARITY, badgeBonusHp } from '../data/badges';

/**
 * The moment a badge is earned.
 *
 * ── WHY THIS IS A MODAL AND NOT A TOAST ───────────────────────────────────
 * A toast is for information you can ignore. Earning a badge is the payoff for
 * everything else in the app, and 95 of them exist precisely so that payoff
 * lands often. It gets the screen for as long as the user wants it, and closes
 * on a tap.
 *
 * ── WHAT IT DOES NOT DO ───────────────────────────────────────────────────
 * No sound, no haptic burst, no confetti physics, no "share to unlock". The
 * medal scales in, a ring pulses out behind it, and that is the whole effect.
 * docs/PRODUCT-NOTES.md warns against reward mechanics engineered to hook
 * rather than to acknowledge — "keep it light and transparent" — and a
 * celebration is exactly the surface where that line gets crossed.
 *
 * It also never appears more than one at a time. See useNewBadges().
 */


export function BadgeCelebration({
  badge,
  onDismiss,
}: {
  badge: Badge | null;
  onDismiss: () => void;
}) {
  const c = useTheme();
  const styles = useStyles();

  const pop = useSharedValue(0);
  const halo = useSharedValue(0);

  useEffect(() => {
    if (!badge) {
      pop.value = 0;
      halo.value = 0;
      return;
    }
    // The medal overshoots once and settles — the same spring the podium uses,
    // so the app has one idea of what "arriving" looks like.
    pop.value = withSpring(1, {
      damping: 8,
      stiffness: 150,
      reduceMotion: ReduceMotion.System,
    });
    // A ring expands out from behind it, twice, then stops. Twice reads as
    // celebration; looping forever reads as a loading spinner.
    halo.value = withDelay(
      120,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }),
          withTiming(0, { duration: 0 })
        ),
        2,
        false
      )
    );
  }, [badge, pop, halo]);

  const medalStyle = useAnimatedStyle(() => ({
    opacity: pop.value,
    transform: [{ scale: 0.5 + pop.value * 0.5 }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (1 - halo.value) * 0.5,
    transform: [{ scale: 1 + halo.value * 0.9 }],
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: pop.value,
    transform: [{ translateY: (1 - pop.value) * 24 }],
  }));

  if (!badge) return null;
  const rarity = RARITY[badge.rarity];

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onDismiss}>
      {/* Tapping anywhere closes it. A celebration that traps you is a dialog. */}
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onDismiss}>
        <Animated.View style={[styles.card, { borderColor: rarity.color + '66' }, cardStyle]}>
          <Text style={[styles.eyebrow, { color: rarity.color }]}>
            {rarity.label} BADGE EARNED
          </Text>

          <View style={styles.medalWrap}>
            <Animated.View
              style={[styles.halo, { borderColor: rarity.color }, haloStyle]}
              pointerEvents="none"
            />
            <Animated.View
              style={[
                styles.medal,
                { borderColor: rarity.color, backgroundColor: rarity.color + '22' },
                medalStyle,
              ]}
            >
              <Text style={styles.medalIcon}>{badge.icon}</Text>
            </Animated.View>
          </View>

          <Text style={styles.name}>{badge.name}</Text>
          <Text style={styles.flavour}>{badge.flavour}</Text>

          <View style={[styles.bonus, { borderColor: c.health + '55' }]}>
            <Text style={[styles.bonusText, { color: c.health }]}>
              +{badgeBonusHp(badge)} Health Points
            </Text>
          </View>

          <Text style={styles.dismiss}>Tap to continue</Text>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: '#000000CC',
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
    },
    card: {
      width: '100%',
      maxWidth: 340,
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      borderWidth: 1,
      paddingVertical: spacing.xl,
      paddingHorizontal: spacing.lg,
    },
    eyebrow: { ...typography.tiny, letterSpacing: 1.4, fontWeight: '800' },
    medalWrap: {
      width: 132,
      height: 132,
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: spacing.md,
    },
    halo: { position: 'absolute', width: 108, height: 108, borderRadius: 54, borderWidth: 2 },
    medal: {
      width: 104,
      height: 104,
      borderRadius: 52,
      borderWidth: 3,
      alignItems: 'center',
      justifyContent: 'center',
    },
    medalIcon: { fontSize: 46 },
    name: { ...typography.h2, color: colors.text, textAlign: 'center' },
    flavour: {
      ...typography.caption,
      color: colors.textDim,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
    bonus: {
      marginTop: spacing.lg,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      borderWidth: 1,
    },
    bonusText: { ...typography.bodyBold },
    dismiss: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.lg },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
