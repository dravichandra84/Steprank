
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { Badge, RARITY } from '../data/badges';
import { Fill, fillDelay } from './Fill';

/**
 * The badge grid — one medal per badge, three to a row.
 *
 * ── WHY EVERY HEIGHT HERE IS EXPLICIT ─────────────────────────────────────
 * Cells used to size themselves from their content: a 62pt medal, then a name
 * capped at two lines with a `minHeight` of 26, then a bar, then a meta line.
 * `typography.tiny` sets fontSize 11 and no lineHeight, so the real height of
 * two lines came from the platform's default leading — slightly MORE than the
 * 26 the layout assumed. Cells in a wrapping row then disagreed about their own
 * height by a point or two, names with different word counts disagreed by
 * more, and rows collided.
 *
 * So the name box is a fixed `NAME_LINE_HEIGHT * 2`, the meta line is fixed,
 * and the cell as a whole is a fixed `CELL_HEIGHT`. A grid of 95 identical
 * objects has no reason to let content decide the geometry, and fixing it
 * removes the whole class of bug rather than nudging a magic number.
 *
 * ── PROGRESS IS ALWAYS THE BADGE'S OWN METRIC ─────────────────────────────
 * A locked badge used to read "38% have it", which says nothing about how
 * close YOU are — the one thing the grid is being scanned for. Every badge now
 * shows its own progress in its own unit: `4,230 / 10,000 steps`. Rarity moved
 * to the detail screen, where it is context rather than a substitute for it.
 */

const NAME_LINE_HEIGHT = 14;
const MEDAL_SIZE = 62;
/** medal + name(2 lines) + bar + meta, with the gaps between them. */
const CELL_HEIGHT = MEDAL_SIZE + NAME_LINE_HEIGHT * 2 + 3 + 14 + spacing.md + 14;

/** `2,400 / 10,000 steps`, or a bare count when the badge has no unit. */
function progressLabel(badge: Badge): string {
  const p = badge.progress.toLocaleString();
  const t = badge.target.toLocaleString();
  return badge.unit ? `${p}/${t} ${badge.unit}` : `${p}/${t}`;
}

export function BadgeMedal({
  badge,
  onPress,
  delay = 0,
}: {
  badge: Badge;
  onPress: () => void;
  delay?: number;
}) {
  const c = useTheme();
  const styles = useStyles();
  const color = RARITY[badge.rarity].color;
  const pct = badge.target > 0 ? Math.min(1, badge.progress / badge.target) : 0;

  return (
    <TouchableOpacity style={styles.cell} onPress={onPress} activeOpacity={0.75}>
      <View
        style={[
          styles.medal,
          badge.earned
            ? { borderColor: color, backgroundColor: color + '1F' }
            : { borderColor: c.border, backgroundColor: c.surface },
        ]}
      >
        <Text style={[styles.icon, !badge.earned && styles.iconLocked]}>{badge.icon}</Text>
      </View>

      <Text
        style={[styles.name, !badge.earned && { color: c.textDim }]}
        numberOfLines={2}
        ellipsizeMode="tail"
      >
        {badge.name}
      </Text>

      {/* Every badge gets a track, earned or not, so rows read as one scale
          and the shape of what's left is visible at a glance. */}
      <View style={styles.track}>
        <Fill progress={badge.earned ? 1 : pct} color={color} style={styles.fill} delay={delay} />
      </View>

      <Text style={[styles.meta, badge.earned && { color }]} numberOfLines={1}>
        {badge.earned ? '✓ earned' : progressLabel(badge)}
      </Text>
    </TouchableOpacity>
  );
}

export function BadgeGrid({
  badges,
  onSelect,
}: {
  badges: Badge[];
  onSelect: (id: string) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.grid}>
      {badges.map((b, i) => (
        <BadgeMedal key={b.id} badge={b} onPress={() => onSelect(b.id)} delay={fillDelay(i)} />
      ))}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: {
      width: '33.33%',
      height: CELL_HEIGHT,
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: 2,
    },
    medal: {
      width: MEDAL_SIZE,
      height: MEDAL_SIZE,
      borderRadius: radii.pill,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    icon: { fontSize: 27 },
    iconLocked: { opacity: 0.3 },
    name: {
      ...typography.tiny,
      // Explicit line height and a fixed box: see the header note.
      lineHeight: NAME_LINE_HEIGHT,
      height: NAME_LINE_HEIGHT * 2,
      color: colors.text,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
    track: {
      height: 3,
      width: '70%',
      borderRadius: radii.pill,
      backgroundColor: colors.neutral,
      overflow: 'hidden',
      marginTop: 4,
    },
    fill: { height: '100%', borderRadius: radii.pill },
    meta: {
      ...typography.tiny,
      lineHeight: 14,
      height: 14,
      color: colors.textFaint,
      marginTop: 3,
      textAlign: 'center',
    },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
