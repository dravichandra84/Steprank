
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import {
  REACTIONS,
  REACTION_DAILY_LIMIT,
  ReactionKey,
  ReactionTally,
  canReact,
} from '../data/reactions';

/**
 * The reaction strip — four fixed emoji, tap to add one.
 *
 * Shared by the friends list and the clan roster so the gesture is identical in
 * both places. It deliberately shows counts but never a total ranking: a "most
 * reacted-to member" board is the thing that would turn an unranked social
 * surface back into a leaderboard.
 *
 * When the daily limit is reached the buttons stay visible and the reason is
 * printed underneath, matching how `canCheer` is rendered — this codebase says
 * why rather than greying out in silence.
 */

export function ReactionRow({
  tally,
  sentToday,
  connected = true,
  onReact,
}: {
  tally: ReactionTally;
  sentToday: number;
  connected?: boolean;
  onReact: (key: ReactionKey) => void;
}) {
  const c = useTheme();
  const styles = useStyles();
  const gate = canReact(sentToday, connected);

  return (
    <View>
      <View style={styles.row}>
        {REACTIONS.map((key) => {
          const count = tally[key] ?? 0;
          const mine = count > 0;
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.chip,
                mine && { borderColor: c.primary + '77', backgroundColor: c.primary + '14' },
                !gate.allowed && styles.chipOff,
              ]}
              disabled={!gate.allowed}
              onPress={() => onReact(key)}
              activeOpacity={0.7}
            >
              <Text style={styles.emoji}>{key}</Text>
              {count > 0 && <Text style={styles.count}>{count}</Text>}
            </TouchableOpacity>
          );
        })}
      </View>

      {!gate.allowed && <Text style={styles.note}>{gate.reason}</Text>}
      {gate.allowed && sentToday > 0 && (
        <Text style={styles.note}>
          {sentToday} of {REACTION_DAILY_LIMIT} sent today
        </Text>
      )}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs + 2,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceHigh,
    },
    chipOff: { opacity: 0.45 },
    emoji: { fontSize: 15 },
    count: { ...typography.captionBold, color: colors.textDim },
    note: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.xs },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
