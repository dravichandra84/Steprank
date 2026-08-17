import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  FadeIn,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';

/**
 * Tap-to-expand section. The core pattern for keeping screens calm: show the
 * headline number, hide the explanation until someone asks for it.
 *
 * ── WHY REANIMATED, NOT LayoutAnimation ───────────────────────────────────
 * This used `LayoutAnimation`, which is a **no-op under the New Architecture**
 * — the default in Expo SDK 57. RN says so itself at startup. So none of the
 * motion here has ever actually run on device: sections snapped open and shut,
 * which reads as broken rather than calm and undercuts the whole
 * progressive-disclosure idea this component exists to serve.
 *
 * The translation is deliberately minimal. `overflow: 'hidden'` on `wrap` was
 * always what produced the grow/shrink; `layout` simply animates the height
 * change that was previously instant. The old `create`/`delete` opacity is now
 * `entering` on the body.
 *
 * ── WHY THERE IS NO `exiting` ─────────────────────────────────────────────
 * Entering/exiting animations and `layout` transitions run independently and
 * cannot be synchronised. An `exiting` body would fade for its full duration
 * and only THEN let the parent shrink, turning a 220ms collapse into a 440ms
 * two-stage one. On close the body unmounts immediately and `overflow:
 * 'hidden'` clips it as the card shrinks — which is exactly what the original
 * was trying to do. Do not add `exiting` here "for symmetry".
 * ──────────────────────────────────────────────────────────────────────────
 */

/**
 * Built once at module scope — these are hot paths and the docs recommend not
 * rebuilding them per render.
 *
 * No explicit `.easing()`: Reanimated's web backend logs
 * "Selected easing is not currently supported on web. Using linear easing
 * instead." for cubic-bezier curves like `Easing.inOut(Easing.quad)`, so
 * passing one buys a downgrade on web and console noise on every load. The
 * built-in default is already an ease and matches LayoutAnimation's
 * easeInEaseOut closely enough.
 */
const DURATION = 220;
const LAYOUT = LinearTransition.duration(DURATION);
const FADE_IN = FadeIn.duration(DURATION);

/** Colour follows the clock; layout and type stay static. */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

export function Collapsible({
  title,
  eyebrow,
  value,
  accent: accentProp,
  icon,
  defaultOpen = false,
  children,
}: {
  title: string;
  eyebrow?: string;
  value?: string;
  accent?: string;
  icon?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const c = useTheme();
  const styles = useStyles();
  const accent = accentProp ?? c.primary;
  const [open, setOpen] = useState(defaultOpen);

  // 0 = closed, 1 = open. Drives the chevron, which used to be a static style
  // swap and therefore never animated at all.
  const chevron = useSharedValue(defaultOpen ? 1 : 0);

  const toggle = () => {
    // `open` has not flipped yet at this point, so the target is its inverse.
    chevron.value = withTiming(open ? 0 : 1, { duration: DURATION });
    setOpen((o) => !o);
  };

  /**
   * The old style swap changed rotation AND marginTop (-6 → 6). Animating the
   * rotation while snapping the margin would jump mid-flight, so the nudge
   * moves into the transform. `translateY` comes first so it acts in
   * un-rotated space — reversing the order sends the nudge upward at 180deg.
   *
   * Keeping it a transform also makes the header a constant height, which
   * removes a small layout jitter the margin swap used to cause.
   */
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -6 + chevron.value * 12 },
      { rotate: `${chevron.value * 180}deg` },
    ],
  }));

  return (
    // `layout` does double duty: it animates this card's own height, and its
    // position when a sibling card above it expands.
    <Animated.View layout={LAYOUT} style={[styles.wrap, open && { borderColor: accent + '55' }]}>
      <TouchableOpacity onPress={toggle} activeOpacity={0.7} style={styles.header}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <View style={{ flex: 1, marginLeft: icon ? spacing.md : 0 }}>
          {eyebrow ? <Text style={[styles.eyebrow, { color: accent }]}>{eyebrow}</Text> : null}
          <Text style={styles.title}>{title}</Text>
        </View>
        {value ? <Text style={[styles.value, { color: accent }]}>{value}</Text> : null}
        <Animated.Text style={[styles.chevron, chevronStyle]}>⌄</Animated.Text>
      </TouchableOpacity>

      {open && (
        <Animated.View entering={FADE_IN} style={styles.body}>
          {children}
        </Animated.View>
      )}
    </Animated.View>
  );
}

/** Inline "tap for more" row — lighter than a full Collapsible. */
export function Reveal({ label, children }: { label: string; children: React.ReactNode }) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);

  return (
    // `overflow: 'hidden'` is load-bearing, not cosmetic: the child mounts at
    // full size immediately, so without clipping it visibly spills outside the
    // still-growing root for the whole transition.
    <Animated.View layout={LAYOUT} style={styles.revealWrap}>
      <TouchableOpacity onPress={() => setOpen((o) => !o)} activeOpacity={0.7}>
        <Text style={styles.revealLabel}>
          {open ? 'Hide' : label} {open ? '⌃' : '⌄'}
        </Text>
      </TouchableOpacity>
      {open && (
        <Animated.View entering={FADE_IN} style={{ marginTop: spacing.sm }}>
          {children}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    wrap: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing.lg,
    },
    icon: { fontSize: 22 },
    eyebrow: { ...typography.label, marginBottom: 3 },
    title: { ...typography.bodyBold, color: colors.text },
    value: { ...typography.h3, marginRight: spacing.sm },
    // marginTop is 0 now — the -6/+6 nudge lives in the animated transform.
    chevron: { color: colors.textFaint, fontSize: 18, marginTop: 0 },
    body: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.lg,
    },
    revealWrap: { overflow: 'hidden' },
    revealLabel: { ...typography.tiny, color: colors.textFaint },
  });
