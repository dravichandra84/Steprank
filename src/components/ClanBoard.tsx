import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Avatar } from './ui';
import { Collapsible } from './Collapsible';
import { MEDALS, Podium } from './Podium';
import { radii, spacing, typography } from '../theme/theme';
import { Palette, pillarInk } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { ALL_CLANS, MY_CLAN_MEMBERS, RankedCommunity } from '../data/mockData';
import { CLAN_WORD, rankedMembers } from '../data/community';

/**
 * The clan leaderboard — podium, top rows, and everyone else behind a fold.
 *
 * ── WHY THIS IS A COMPONENT AND NOT PART OF A SCREEN ──────────────────────
 * It used to live inside LeaderboardScreen, which put clan standings two taps
 * away from the Clan tab and directly underneath the individual boards it has
 * nothing to do with. Standings for a group belong with that group. Extracting
 * it was the only way to move it without leaving a second copy behind — and a
 * second copy of a leaderboard is exactly the kind of thing that drifts until
 * two screens disagree about who is winning.
 *
 * One board for everyone: no age filter, no area filter. Clans aren't split by
 * either, so offering the pickers would imply a division that doesn't exist.
 */

const LAYOUT = LinearTransition.springify().damping(18).stiffness(160);

/** How many rows sit above the fold, after the three on the podium. */
const ROWS_BEFORE_FOLD = 8;


export function ClanBoard({ showHint = true }: { showHint?: boolean }) {
  const c = useTheme();
  const styles = useStyles();
  const [openClanId, setOpenClanId] = useState<string | null>(null);

  const toggle = (id: string) => setOpenClanId(openClanId === id ? null : id);

  return (
    <>
      <Animated.View layout={LAYOUT}>
        {showHint && (
          <Text style={styles.hint}>
            {CLAN_WORD} Points are every member's Health Points added together. One board for all
            areas and all ages — {CLAN_WORD.toLowerCase()}s aren't split by either.
          </Text>
        )}

        <Podium
          accent={c.electric}
          entries={ALL_CLANS.slice(0, 3).map((clan) => ({
            id: clan.id,
            emoji: clan.emoji,
            name: clan.name,
            value: clan.clanPoints.toLocaleString(),
            suffix: `${clan.memberCount} members`,
            isSelf: clan.isMine,
          }))}
        />

        <View style={styles.listCard}>
          {ALL_CLANS.slice(3, ROWS_BEFORE_FOLD).map((clan, i) => (
            <ClanRow
              key={clan.id}
              clan={clan}
              rank={i + 4}
              open={openClanId === clan.id}
              onPress={() => toggle(clan.id)}
            />
          ))}
        </View>
      </Animated.View>

      <Collapsible
        icon="🏘️"
        eyebrow="MORE"
        title={`All ${ALL_CLANS.length} ${CLAN_WORD.toLowerCase()}s`}
        accent={c.move}
      >
        {ALL_CLANS.slice(ROWS_BEFORE_FOLD).map((clan, i) => (
          <ClanRow
            key={clan.id}
            clan={clan}
            rank={i + ROWS_BEFORE_FOLD + 1}
            open={openClanId === clan.id}
            onPress={() => toggle(clan.id)}
          />
        ))}
      </Collapsible>
    </>
  );
}

/**
 * Tap a clan to see who's actually carrying it.
 *
 * Only the user's own clan has a real roster in Phase 1 mock data; other clans
 * show a placeholder rather than fabricating members, because inventing named
 * strangers here would make the screen look finished when it isn't.
 */
function ClanRow({
  clan,
  rank,
  open,
  onPress,
}: {
  clan: RankedCommunity;
  rank: number;
  open: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const styles = useStyles();
  const members = clan.isMine ? rankedMembers(MY_CLAN_MEMBERS) : [];

  return (
    <View>
      <TouchableOpacity
        style={[styles.row, clan.isMine && styles.rowSelf]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <Text style={styles.rowRank}>{rank <= 3 ? MEDALS[rank - 1] : rank}</Text>
        <Text style={styles.clanEmoji}>{clan.emoji}</Text>
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={[styles.rowName, clan.isMine && { color: c.primary }]} numberOfLines={1}>
            {clan.name} <Text style={styles.chevron}>{open ? '▾' : '▸'}</Text>
          </Text>
          <Text style={styles.rowSub}>
            {clan.memberCount} members · {clan.avgHp} avg · {clan.pincode}
          </Text>
        </View>
        <Text style={[styles.rowHp, clan.isMine && { color: c.primary }]}>
          {clan.clanPoints.toLocaleString()}
        </Text>
      </TouchableOpacity>

      {open && (
        <View style={styles.clanDetail}>
          {members.length ? (
            <>
              <Text style={styles.clanDetailHead}>WHO'S CONTRIBUTING</Text>
              {members.map((m) => (
                <View key={m.id} style={styles.memberRow}>
                  <Text style={styles.memberRank}>{m.rank}</Text>
                  <Avatar emoji={m.avatar} size={26} />
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={[styles.memberName, m.id === 'self' && { color: c.primary }]}>
                      {m.name}
                    </Text>
                    <Text style={styles.rowSplit}>
                      <Text style={{ color: pillarInk('heart', c) }}>{m.heart}</Text>
                      {' · '}
                      <Text style={{ color: pillarInk('mind', c) }}>{m.mind}</Text>
                      {' · '}
                      <Text style={{ color: pillarInk('soul', c) }}>{m.soul}</Text>
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.memberHp}>{m.monthHp.toLocaleString()}</Text>
                    <Text style={styles.memberShare}>{m.sharePct}% of {CLAN_WORD.toLowerCase()}</Text>
                  </View>
                </View>
              ))}
              <Text style={styles.clanDetailNote}>
                {CLAN_WORD} Points are these added together. Every member's share is their own
                Health Points — nothing is redistributed.
              </Text>
            </>
          ) : (
            <Text style={styles.clanDetailNote}>
              Member breakdowns are only shown for your own {CLAN_WORD.toLowerCase()}.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    hint: { ...typography.caption, color: colors.textDim, marginTop: 4 },
    listCard: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: spacing.md,
      overflow: 'hidden',
    },
    row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.xs },
    rowSelf: { backgroundColor: colors.primary + '14' },
    rowRank: { ...typography.captionBold, color: colors.textFaint, width: 26 },
    rowName: { ...typography.bodyBold, color: colors.text },
    rowSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
    rowHp: { ...typography.bodyBold, color: colors.text },
    rowSplit: { ...typography.tiny, marginTop: 2 },
    clanEmoji: { fontSize: 22, width: 32, textAlign: 'center' },
    chevron: { color: colors.textFaint },
    clanDetail: {
      backgroundColor: colors.bg,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    clanDetailHead: { ...typography.label, color: colors.textFaint, marginTop: spacing.md },
    clanDetailNote: {
      ...typography.tiny,
      color: colors.textFaint,
      marginTop: spacing.sm,
      lineHeight: 15,
    },
    memberRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
    memberRank: { ...typography.tiny, color: colors.textFaint, width: 18 },
    memberName: { ...typography.captionBold, color: colors.text },
    memberHp: { ...typography.captionBold, color: colors.text },
    memberShare: { ...typography.tiny, color: colors.textFaint },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
