
import { StyleSheet, Text, View } from 'react-native';
import { useEffect } from 'react';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';

/**
 * A three-step podium, shared by every board that has a top three.
 *
 * ── WHY IT IS SHARED ──────────────────────────────────────────────────────
 * Four surfaces now show one: your area, All Stars, the clan board, and the
 * MVPs inside your own clan. They were going to be four copies of the same
 * spring timing and the same silver-left / gold-centre / bronze-right
 * ordering, which is exactly how two of them end up subtly different after a
 * few edits.
 *
 * ── WHAT THE ACCENT MAY AND MAY NOT TOUCH ─────────────────────────────────
 * The accent tints the step block and the value, so each board is
 * distinguishable while scrolling — they are structurally identical (three
 * faces, three numbers) and without it they read as one long list.
 *
 * It never touches the medal ring. 1st is gold, 2nd silver, 3rd bronze on
 * every board, because that is the part a reader decodes without a legend.
 * Recolouring rank itself would make each board legible only on its own terms.
 */

export const MEDALS = ['🥇', '🥈', '🥉'];

export interface PodiumEntry {
  id: string;
  emoji: string;
  name: string;
  /** The headline figure — points, HP, whatever the board ranks on. */
  value: string;
  /** Small line under the value: a tier icon, a member count, a label. */
  suffix?: string;
  isSelf?: boolean;
}

export function PodiumSpot({
  entry,
  place,
  accent,
}: {
  entry: PodiumEntry;
  place: number;
  accent?: string;
}) {
  const c = useTheme();
  const styles = useStyles();
  const isFirst = place === 1;
  // From the palette, not hardcoded. Silver and bronze used to be literal hexes
  // here, so two thirds of every podium ignored the clock entirely and stayed
  // the same colour at noon and midnight.
  const medal = place === 1 ? c.gold : place === 2 ? c.silver : c.bronze;
  const tint = accent ?? medal;

  // ── The bounce, replayed on every appearance ────────────────────────────
  // This used to be an `entering=` animation, which fires on MOUNT only. The
  // tab navigator keeps screens mounted, so the podium bounced once per app
  // launch and then sat still forever after — the one time you were least
  // likely to be looking at it. Driving it from `useIsFocused` instead means
  // it plays every time the board comes back on screen.
  //
  // 1st is delayed longest so the eye lands on the winner last.
  const delay = place === 1 ? 220 : place === 2 ? 60 : 140;
  const rise = useSharedValue(0);
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused) {
      rise.value = 0;
      return;
    }
    rise.value = withDelay(
      delay,
      withSpring(1, {
        damping: 9,      // a visible overshoot, not enough to read as a glitch
        stiffness: 140,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [focused, delay, rise]);

  const bounce = useAnimatedStyle(() => ({
    opacity: rise.value,
    transform: [{ translateY: (1 - rise.value) * 28 }],
  }));

  return (
    <Animated.View style={[styles.spot, isFirst && styles.first, bounce]}>
      <Text style={styles.medal}>{MEDALS[place - 1]}</Text>
      <View style={[styles.avatar, { borderColor: medal }, isFirst && styles.avatarFirst]}>
        <Text style={isFirst ? styles.emojiFirst : styles.emoji}>{entry.emoji}</Text>
      </View>
      <Text style={[styles.name, entry.isSelf && { color: c.primary }]} numberOfLines={1}>
        {entry.name}
      </Text>
      <Text style={[styles.value, { color: tint }]}>{entry.value}</Text>
      {entry.suffix ? (
        <Text style={styles.suffix} numberOfLines={1}>
          {entry.suffix}
        </Text>
      ) : null}
      <View
        style={[
          styles.block,
          // Solid, not a tinted wash. A translucent block over a dark
          // background reads as a placeholder; a solid one reads as a plinth,
          // which is the object it is meant to be.
          //
          // ALWAYS its own metal, never the board `accent`. A gold-accented
          // board painted all three plinths gold, which made a podium — the one
          // chart everybody can read without a legend — say nothing about who
          // came second. The accent still tints the value text, which is where
          // a board-wide flourish belongs.
          { height: isFirst ? 34 : place === 2 ? 24 : 16, backgroundColor: medal },
        ]}
      />
    </Animated.View>
  );
}

/** Silver-left, gold-centre, bronze-right — the shape people read without a legend. */
export function Podium({ entries, accent }: { entries: PodiumEntry[]; accent?: string }) {
  const styles = useStyles();
  const top = [entries[1], entries[0], entries[2]].filter(Boolean);
  if (top.length === 0) return null;
  return (
    <View style={styles.podium}>
      {top.map((e) => (
        <PodiumSpot key={e.id} entry={e} place={entries.indexOf(e) + 1} accent={accent} />
      ))}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    podium: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, marginTop: spacing.md },
    spot: { flex: 1, alignItems: 'center' },
    first: { marginBottom: 0 },
    medal: { fontSize: 18 },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
      marginTop: 2,
    },
    avatarFirst: { width: 60, height: 60, borderRadius: 30, borderWidth: 3 },
    emoji: { fontSize: 22 },
    emojiFirst: { fontSize: 28 },
    name: { ...typography.tiny, color: colors.text, marginTop: spacing.sm, textAlign: 'center' },
    value: { ...typography.captionBold, marginTop: 2 },
    suffix: { ...typography.tiny, color: colors.textFaint, marginTop: 1 },
    block: {
      width: '86%',
      borderTopLeftRadius: radii.sm,
      borderTopRightRadius: radii.sm,
      marginTop: spacing.sm,
    },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
