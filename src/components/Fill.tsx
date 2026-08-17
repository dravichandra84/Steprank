import { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

/**
 * Every progress bar in the app fills from empty when its screen opens.
 *
 * ── WHY ONE COMPONENT ─────────────────────────────────────────────────────
 * There were fifteen hand-rolled `width: \`${pct * 100}%\`` fills across nine
 * files, plus the two shared primitives. Animating them one at a time would
 * have produced fifteen slightly different durations and easings, which is
 * worse than none — bars that fill at different speeds on the same screen read
 * as jank rather than as motion.
 *
 * ── WHY IT REPLAYS ON FOCUS, NOT JUST ON MOUNT ────────────────────────────
 * The tab navigator keeps screens mounted, so a mount-only animation would
 * play once per app launch and never again. `useIsFocused` resets the value
 * when the screen goes away and re-runs it on return, which is what "fills up
 * when the screen is opened" actually means on a tab bar. The reset happens
 * while the screen is off-camera, so nothing flickers.
 *
 * ── WHY WIDTH AND NOT scaleX ──────────────────────────────────────────────
 * `scaleX` would be cheaper, but these fills sit inside tracks with
 * `overflow: 'hidden'` and rounded ends; scaling a rounded rectangle distorts
 * the cap, and a right-anchored transform-origin would need setting on every
 * one of them. Width is animated on the UI thread here anyway, and these are
 * short one-shot animations, not continuous ones.
 *
 * ── ACCESSIBILITY ─────────────────────────────────────────────────────────
 * `ReduceMotion.System` means a user who has asked their phone to stop moving
 * things gets the final value immediately, with no animation. That is the
 * Reanimated default, but it is stated explicitly because it is the one
 * property here that must not be "tidied away".
 */

/** One duration and one curve for every bar in the app. */
export const FILL_DURATION = 620;
const EASING = Easing.out(Easing.cubic);

/**
 * Staggering.
 *
 * A row of bars filling in perfect unison looks mechanical; a small cascade
 * reads as the screen coming to life. Capped so a long list (95 badges, 25
 * leaderboard rows) doesn't leave the last item waiting a second and a half.
 */
export const FILL_STAGGER = 45;
const MAX_STAGGER = 400;

export function fillDelay(index = 0): number {
  return Math.min(index * FILL_STAGGER, MAX_STAGGER);
}

/**
 * Animated 0→progress, replayed whenever the screen regains focus.
 *
 * `progress` is a 0–1 fraction. Returns a shared value the caller turns into
 * whatever style it needs — width for bars, rotation for the ring.
 */
export function useFillProgress(progress: number, delay = 0) {
  const target = Math.max(0, Math.min(1, progress));
  const value = useSharedValue(0);
  const focused = useIsFocused();

  useEffect(() => {
    if (!focused) {
      // Off-camera, so this is invisible — it just arms the next entrance.
      value.value = 0;
      return;
    }
    value.value = withDelay(
      delay,
      withTiming(target, {
        duration: FILL_DURATION,
        easing: EASING,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [focused, target, delay, value]);

  return value;
}

/**
 * The filled part of a horizontal track.
 *
 * Drop-in for the `<View style={[styles.fill, { width: '42%' }]} />` this
 * replaces: pass the same style, and give `progress` the fraction that used to
 * be interpolated into the width.
 */
export function Fill({
  progress,
  color,
  style,
  delay = 0,
  minPct = 0,
}: {
  progress: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  delay?: number;
  /**
   * Floor, in percent, so a bar that has barely started still shows a sliver
   * rather than nothing. Several callers used `Math.max(3, …)` for this.
   */
  minPct?: number;
}) {
  const value = useFillProgress(progress, delay);
  const animated = useAnimatedStyle(() => ({
    width: `${Math.max(minPct, value.value * 100)}%`,
  }));
  return <Animated.View style={[style, { backgroundColor: color }, animated]} />;
}

/** The same thing for a vertical bar — sparklines and chart columns. */
export function FillColumn({
  progress,
  color,
  style,
  delay = 0,
  minPct = 0,
}: {
  progress: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  delay?: number;
  minPct?: number;
}) {
  const value = useFillProgress(progress, delay);
  const animated = useAnimatedStyle(() => ({
    height: `${Math.max(minPct, value.value * 100)}%`,
  }));
  return <Animated.View style={[style, { backgroundColor: color }, animated]} />;
}

/**
 * A segment whose WIDTH is fixed and whose fullness is carried by opacity.
 *
 * The Today hero bar is three segments sized by the pillar weights — 70 / 20 /
 * 10 — and those proportions are constant. Animating their widths would say
 * the weights themselves shift during the day, which is the opposite of true.
 * So the segment holds its width and fades from `from` to its earned opacity.
 */
export function FillOpacity({
  progress,
  color,
  style,
  delay = 0,
  from = 0.2,
}: {
  progress: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  delay?: number;
  from?: number;
}) {
  const value = useFillProgress(progress, delay);
  const animated = useAnimatedStyle(() => ({
    opacity: from + value.value * (1 - from),
  }));
  return <Animated.View style={[style, { backgroundColor: color }, animated]} />;
}
