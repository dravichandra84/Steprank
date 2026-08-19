import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { MONTHLY_REWARDS, RewardOption } from '../data/mockData';

/**
 * Reward selection, shown in the account section.
 *
 * Two states, and the difference matters:
 *   - NOT WON YET  → browse what's on offer. Seeing the specific prizes, and
 *                    that you'd get to choose, is the actual lure. "Exciting
 *                    rewards" motivates nobody.
 *   - WON          → pick one. Choice makes a modest prize land better than a
 *                    larger one imposed, and avoids shipping shoes nobody wanted.
 */

/**
 * 180ms to match the old LayoutAnimation config. No `.easing()` — Reanimated's
 * web backend rejects cubic-bezier curves and warns on every load.
 */
const LAYOUT = LinearTransition.duration(180);
const FADE_IN = FadeIn.duration(180);


export function RewardPicker({ hasWon = false, place = 1 }: { hasWon?: boolean; place?: 1 | 2 | 3 }) {
  const styles = useStyles();
  const [tierIdx, setTierIdx] = useState(place - 1);
  const [chosen, setChosen] = useState<string | null>(null);
  const tier = MONTHLY_REWARDS[tierIdx];

  return (
    <View>
      {hasWon ? (
        <View style={styles.wonBanner}>
          <Text style={styles.wonEmoji}>🎉</Text>
          <Text style={styles.wonText}>
            You finished {place === 1 ? '1st' : place === 2 ? '2nd' : '3rd'} last month. Pick your
            reward.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.tabs}>
            {MONTHLY_REWARDS.map((t, i) => (
              <TouchableOpacity
                key={t.place}
                style={[styles.tab, i === tierIdx && styles.tabOn]}
                onPress={() => {
                  setTierIdx(i);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.tabMedal}>{['🥇', '🥈', '🥉'][t.place - 1]}</Text>
                <Text style={[styles.tabText, i === tierIdx && styles.tabTextOn]}>{t.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.browseNote}>
            Finish in the top 3 in your zone and you choose one of these.
          </Text>
        </>
      )}

      <Animated.View style={styles.options} layout={LAYOUT}>
        {tier.options.map((o) => (
          <OptionRow
            key={o.id}
            option={o}
            selectable={hasWon}
            selected={chosen === o.id}
            onSelect={() => setChosen(o.id)}
          />
        ))}
      </Animated.View>

      {/* Animated.View as the PARENT of a Touchable is safe; the reverse is
          not — TouchableOpacity overwrites its children's nativeID, which
          entering animations rely on internally. */}
      {hasWon && chosen && (
        <Animated.View entering={FADE_IN}>
          <TouchableOpacity style={styles.confirm} activeOpacity={0.85}>
            <Text style={styles.confirmText}>Confirm choice</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Without `layout` this hard-jumps when the confirm button appears. */}
      {hasWon && (
        <Animated.Text layout={LAYOUT} style={styles.shipNote}>
          We'll ask for your size and address after you confirm. Every claim is reviewed before
          it ships.
        </Animated.Text>
      )}
    </View>
  );
}

function OptionRow({
  option,
  selectable,
  selected,
  onSelect,
}: {
  option: RewardOption;
  selectable: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const styles = useStyles();
  const Wrapper: any = selectable ? TouchableOpacity : View;
  return (
    <Animated.View layout={LAYOUT} entering={FADE_IN}>
    <Wrapper
      style={[styles.option, selected && styles.optionOn]}
      onPress={selectable ? onSelect : undefined}
      activeOpacity={0.85}
    >
      <Text style={styles.optionEmoji}>{option.emoji}</Text>
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={styles.optionLabel}>{option.label}</Text>
        <Text style={styles.optionDetail}>{option.detail}</Text>
      </View>
      {selectable && (
        <View style={[styles.radio, selected && styles.radioOn]}>
          {selected && <Text style={styles.radioTick}>✓</Text>}
        </View>
      )}
    </Wrapper>
    </Animated.View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  wonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.gold + '1A',
    borderWidth: 1,
    borderColor: colors.gold + '66',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  wonEmoji: { fontSize: 20 },
  wonText: { ...typography.caption, color: colors.text, flex: 1 },

  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabOn: { borderColor: colors.gold, backgroundColor: colors.gold + '18' },
  tabMedal: { fontSize: 15 },
  tabText: { ...typography.tiny, color: colors.textDim, marginTop: 2 },
  tabTextOn: { color: colors.gold },
  browseNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.sm },

  options: { marginTop: spacing.md, gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
    padding: spacing.md,
  },
  optionOn: { borderColor: colors.gold, backgroundColor: colors.gold + '14' },
  optionEmoji: { fontSize: 22 },
  optionLabel: { ...typography.bodyBold, color: colors.text },
  optionDetail: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.gold, backgroundColor: colors.gold },
  radioTick: { ...typography.tiny, color: colors.bg },

  confirm: {
    marginTop: spacing.md,
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  confirmText: { ...typography.bodyBold, color: colors.bg },
  shipNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
