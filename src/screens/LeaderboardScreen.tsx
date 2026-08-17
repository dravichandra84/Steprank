import { useState, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/ui';
import { Collapsible } from '../components/Collapsible';
import { LevelBackdrop } from '../components/LevelHeader';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import {
  ALL_CLANS,
  ALL_STARS,
  MY_AGE_BAND,
  MY_CLAN_GLOBAL_RANK,
  MY_CLAN_MEMBERS,
  MY_COMMUNITY,
  MY_HEALTH,
  MY_TIER,
  RankedCommunity,
  RankedPerson,
  YEAR_HP,
  myAgeBandRank,
  zonePeopleByBand,
} from '../data/mockData';
import { TIERS, daysUntilMonthReset, daysUntilTierReset } from '../data/tiers';
import { HEALTH, POINTS, POINT_ORDER } from '../data/points';
import { AGE_BANDS, AGE_BAND_ORDER } from '../data/ageTargets';
import { CLAN_WORD, rankedMembers } from '../data/community';
import { useApp } from '../context/AppContext';
import { displayName } from '../data/identity';
import { AgeBand, Zone, ZONE_LABELS } from '../types';

const ZONES: Zone[] = ['north', 'east', 'south', 'west'];
const MEDALS = ['🥇', '🥈', '🥉'];
const TIER_BY_KEY = Object.fromEntries(TIERS.map((t) => [t.key, t]));

/** Signup is 18+, so the youth band never appears as a filter. */
const BANDS: AgeBand[] = AGE_BAND_ORDER.filter((b) => b !== 'youth');

/**
 * The showcase screen, so it opens with the two answers people came for —
 * "where am I" and "where's my clan" — before any filter or table.
 *
 * Defaults are the user's own area and age band, because a leaderboard you
 * have to configure before it means anything is a leaderboard nobody reads.
 * The pickers are there, just not first.
 */

/** Matches Collapsible's 220ms so sibling slides stay in step with it. */
const LAYOUT = LinearTransition.duration(220);

/** Colour follows the clock; layout and type stay static. */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

export default function LeaderboardScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { profile } = useApp();
  const homeZone: Zone = profile?.zone ?? 'south';

  const [viewZone, setViewZone] = useState<Zone>(homeZone);
  const [viewBand, setViewBand] = useState<AgeBand>(MY_AGE_BAND);
  const [openClanId, setOpenClanId] = useState<string | null>(null);

  const mine = myAgeBandRank(homeZone, MY_AGE_BAND);
  const board = zonePeopleByBand(viewZone, viewBand);
  const isDefaultView = viewZone === homeZone && viewBand === MY_AGE_BAND;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <LevelBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Standings</Text>

        {/* ── 1. WHO YOU ARE, AND WHERE YOU STAND ─────────────────────
            One banner, not two anonymous cards.

            This used to be a pair of tiles reading "YOU · #7" and "CLAN · #6".
            Both labels were placeholders for information the app already has:
            the user's nickname and avatar are on every leaderboard row below,
            so the one place they were missing was the row describing the
            reader. A rank is also more legible attached to a name than floating
            under the word "you". */}
        <View style={[styles.meBanner, { borderColor: MY_TIER.color + '55' }]}>
          <View style={styles.meTop}>
            <Avatar emoji={profile?.avatar ?? '🏃'} size={48} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={styles.meName}>{displayName(profile)}</Text>
              <Text style={styles.meArea}>
                {AGE_BANDS[MY_AGE_BAND].label} · {ZONE_LABELS[homeZone].replace(' Bengaluru', '')}
              </Text>
            </View>
            <View style={[styles.tierPip, { borderColor: MY_TIER.color, backgroundColor: MY_TIER.color + '22' }]}>
              <Text style={styles.tierPipIcon}>{MY_TIER.icon}</Text>
              <Text style={[styles.tierPipName, { color: MY_TIER.color }]}>{MY_TIER.name}</Text>
            </View>
          </View>

          <View style={styles.meRanks}>
            <View style={styles.meRankCol}>
              {/* No rank yet is a real state — you've just moved area. Say
                  that, rather than printing an impossible "#0". */}
              <Text style={[styles.meRankBig, { color: MY_TIER.color }]}>
                {mine.rank === null ? '—' : `#${mine.rank}`}
              </Text>
              <Text style={styles.meRankLabel}>
                {mine.rank === null ? 'new here' : `your rank · of ${mine.total}`}
              </Text>
            </View>
            <View style={styles.meRankDivider} />
            <View style={styles.meRankCol}>
              <Text style={[styles.meRankBig, { color: c.electric }]}>#{MY_CLAN_GLOBAL_RANK}</Text>
              <Text style={styles.meRankLabel} numberOfLines={1}>
                {MY_COMMUNITY.emoji} {MY_COMMUNITY.name} · of {ALL_CLANS.length}
              </Text>
            </View>
          </View>
        </View>

        {/* ── 2. YOUR POINTS, BROKEN DOWN ─────────────────────────────── */}
        <View style={styles.hpCard}>
          <View style={styles.hpTop}>
            <View>
              <Text style={styles.hpTotal}>{MY_HEALTH.total.toLocaleString()}</Text>
              <Text style={styles.hpUnit}>{HEALTH.icon} HEALTH POINTS THIS MONTH</Text>
            </View>
            <View style={[styles.tierPip, { borderColor: MY_TIER.color, backgroundColor: MY_TIER.color + '22' }]}>
              <Text style={styles.tierPipIcon}>{MY_TIER.icon}</Text>
              <Text style={[styles.tierPipName, { color: MY_TIER.color }]}>{MY_TIER.name}</Text>
            </View>
          </View>

          {POINT_ORDER.map((k) => {
            const meta = POINTS[k];
            const pct = MY_HEALTH.total ? (MY_HEALTH[k] / MY_HEALTH.total) * 100 : 0;
            return (
              <View key={k} style={styles.hpBar}>
                <Text style={styles.hpBarLabel}>
                  {meta.icon} {meta.name}
                </Text>
                <View style={styles.hpTrack}>
                  <View style={[styles.hpFill, { width: `${pct}%`, backgroundColor: meta.color }]} />
                </View>
                <Text style={[styles.hpBarValue, { color: meta.color }]}>{MY_HEALTH[k]}</Text>
              </View>
            );
          })}

          <Text style={styles.resetNote}>
            Points reset in {daysUntilMonthReset()} days · {MY_TIER.name} tier from{' '}
            {YEAR_HP.toLocaleString()} HP this year, resets in {daysUntilTierReset()} days ·
            lifetime total is kept forever in your ledger.
          </Text>
        </View>

        {/* ── 3. INDIVIDUAL BOARD — your area + age band by default ───── */}
        <Text style={styles.sectionLabel}>INDIVIDUAL</Text>
        <Text style={styles.sectionHint}>
          {isDefaultView
            ? 'Your area and your age group — everyone here has a target scaled to their own age, so points compare directly.'
            : `Viewing ${ZONE_LABELS[viewZone]} · ${AGE_BANDS[viewBand].label}. You only compete for prizes in your own area and age group.`}
        </Text>

        <View style={styles.filterBlock}>
          <Text style={styles.filterLabel}>AREA</Text>
          <View style={styles.chipRow}>
            {ZONES.map((z) => (
              <Chip
                key={z}
                label={ZONE_LABELS[z].replace(' Bengaluru', '')}
                active={viewZone === z}
                color={c.electric}
                onPress={() => setViewZone(z)}
              />
            ))}
          </View>

          <Text style={[styles.filterLabel, { marginTop: spacing.md }]}>AGE GROUP</Text>
          <View style={styles.chipRow}>
            {BANDS.map((b) => (
              <Chip
                key={b}
                label={AGE_BANDS[b].label}
                active={viewBand === b}
                color={c.hype}
                onPress={() => setViewBand(b)}
              />
            ))}
          </View>

          {!isDefaultView && (
            <TouchableOpacity
              onPress={() => {
                setViewZone(homeZone);
                setViewBand(MY_AGE_BAND);
              }}
            >
              <Text style={styles.resetLink}>← Back to mine</Text>
            </TouchableOpacity>
          )}
        </View>

        {board.length ? (
          <>
            {/* Podium. The top three get scale and gold, because a leaderboard
                that renders #1 as just another row gives nobody anything to
                want. Silver-left / gold-centre / bronze-right is the shape
                people already read without a legend. */}
            <PersonPodium people={board} />

            <View style={styles.listCard}>
              {board.slice(3, 25).map((p, i) => (
                <PersonRow key={p.id} person={p} rank={i + 4} />
              ))}
            </View>

            {/* If you're outside the 25, show where you actually are rather
                than silently omitting you — an absent user assumes it's broken. */}
            {!board.slice(0, 25).some((p) => p.isSelf) &&
              board.some((p) => p.isSelf) && (
                <View style={styles.listCard}>
                  <Text style={styles.outsideNote}>Your position</Text>
                  {board
                    .filter((p) => p.isSelf)
                    .map((p) => (
                      <PersonRow key={p.id} person={p} rank={board.indexOf(p) + 1} />
                    ))}
                </View>
              )}

            <Text style={styles.chaseNote}>
              {(() => {
                const idx = board.findIndex((p) => p.isSelf);
                if (idx === 0) return 'You’re #1 here. Someone is trying to take it.';
                if (idx < 0) return `Top 25 of ${board.length}.`;
                const ahead = board[idx - 1];
                const gap = ahead.hp.total - board[idx].hp.total;
                return `${gap.toLocaleString()} HP behind ${ahead.name} at #${idx}. Roughly ${Math.ceil(gap / 65)} good days.`;
              })()}
            </Text>
          </>
        ) : (
          <View style={styles.listCard}>
            <Text style={styles.empty}>Nobody in this age group here yet.</Text>
          </View>
        )}

        {/* ── 4. ALL STARS — every area, every age group ──────────────── */}
        <Text style={styles.sectionLabel}>ALL STARS</Text>
        <Text style={styles.sectionHint}>
          The best across every area and every age group. No filters — this is the whole city.
        </Text>
        {/* All Stars gets its own podium and its own accent. It is the same
            shape as the board above it, so without a colour of its own the two
            read as one long list. */}
        <PersonPodium people={ALL_STARS} accent={c.hype} />
        <View style={styles.listCard}>
          {ALL_STARS.slice(3, 8).map((p, i) => (
            <PersonRow key={p.id} person={p} rank={i + 4} showZone showBand />
          ))}
        </View>
        <Collapsible icon="⭐" eyebrow="MORE" title="Full All Stars top 20" accent={c.gold}>
          {ALL_STARS.slice(8, 20).map((p, i) => (
            <PersonRow key={p.id} person={p} rank={i + 9} showZone showBand />
          ))}
        </Collapsible>

        {/* ── 5. CLAN BOARD — one board, no filters ─────────────────────
            Wrapped in `layout` so it slides when the All Stars Collapsible
            above expands. LayoutAnimation moved every sibling for free;
            Reanimated is opt-in per component. */}
        <Animated.View layout={LAYOUT}>
        <Text style={styles.sectionLabel}>{CLAN_WORD.toUpperCase()}S</Text>
        <Text style={styles.sectionHint}>
          {CLAN_WORD} Points are every member's Health Points added together. One board for all
          areas and all ages — clans aren't split by either.
        </Text>
        <View style={styles.podium}>
          {[ALL_CLANS[1], ALL_CLANS[0], ALL_CLANS[2]].filter(Boolean).map((clan) => (
            <PodiumSpot
              key={clan.id}
              emoji={clan.emoji}
              name={clan.name}
              value={clan.clanPoints.toLocaleString()}
              suffix={`${clan.memberCount} members`}
              place={ALL_CLANS.indexOf(clan) + 1}
              accent={c.electric}
              isSelf={clan.isMine}
            />
          ))}
        </View>
        <View style={styles.listCard}>
          {ALL_CLANS.slice(3, 8).map((clan, i) => (
            <ClanRow
              key={clan.id}
              clan={clan}
              rank={i + 4}
              open={openClanId === clan.id}
              onPress={() => setOpenClanId(openClanId === clan.id ? null : clan.id)}
            />
          ))}
        </View>
        </Animated.View>
        <Collapsible icon="🏘️" eyebrow="MORE" title={`All ${ALL_CLANS.length} ${CLAN_WORD.toLowerCase()}s`} accent={c.move}>
          {ALL_CLANS.slice(8).map((clan, i) => (
            <ClanRow
              key={clan.id}
              clan={clan}
              rank={i + 9}
              open={openClanId === clan.id}
              onPress={() => setOpenClanId(openClanId === clan.id ? null : clan.id)}
            />
          ))}
        </Collapsible>
      </ScrollView>
    </SafeAreaView>
  );
}

function Chip({
  label,
  active,
  color,
  onPress,
}: {
  label: string;
  active: boolean;
  color: string;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, active && { borderColor: color, backgroundColor: color + '22' }]}
    >
      <Text style={[styles.chipText, active && { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

/**
 * One podium place. Sized by rank so first place is unmistakably first — the
 * hierarchy is carried by the layout, not by a number the eye has to read.
 */
/**
 * One podium step, for any board.
 *
 * ── WHY IT TAKES AN ACCENT ────────────────────────────────────────────────
 * Three boards now have a podium — your area, All Stars, and the clans — and
 * they need to be distinguishable at a glance while scrolling, because they
 * are structurally identical: three faces, three numbers. The accent tints the
 * step block and the value, so each board has its own identity.
 *
 * What the accent deliberately does NOT touch is the medal ring: 1st stays
 * gold, 2nd silver, 3rd bronze on every board, because that is the part the
 * reader decodes without a legend. Recolouring rank itself would make each
 * board readable only on its own terms.
 */
function PodiumSpot({
  emoji,
  name,
  value,
  suffix,
  place,
  accent,
  isSelf,
}: {
  emoji: string;
  name: string;
  value: string;
  suffix?: string;
  place: number;
  accent?: string;
  isSelf?: boolean;
}) {
  const c = useTheme();
  const styles = useStyles();
  const isFirst = place === 1;
  const medal = place === 1 ? c.gold : place === 2 ? '#B8C4D0' : '#C88A56';
  const tint = accent ?? medal;

  return (
    <View style={[styles.podiumSpot, isFirst && styles.podiumFirst]}>
      <Text style={styles.podiumMedal}>{MEDALS[place - 1]}</Text>
      <View style={[styles.podiumAvatar, { borderColor: medal }, isFirst && styles.podiumAvatarFirst]}>
        <Text style={isFirst ? styles.podiumEmojiFirst : styles.podiumEmoji}>{emoji}</Text>
      </View>
      <Text style={[styles.podiumName, isSelf && { color: c.primary }]} numberOfLines={1}>
        {name}
      </Text>
      <Text style={[styles.podiumHp, { color: tint }]}>{value}</Text>
      <Text style={styles.podiumTier}>{suffix}</Text>
      <View
        style={[
          styles.podiumBlock,
          {
            height: isFirst ? 34 : place === 2 ? 24 : 16,
            backgroundColor: tint + '33',
            borderColor: tint + '66',
          },
        ]}
      />
    </View>
  );
}

/** A podium of three people, ordered silver-left / gold-centre / bronze-right. */
function PersonPodium({ people, accent }: { people: RankedPerson[]; accent?: string }) {
  const styles = useStyles();
  const top = [people[1], people[0], people[2]].filter(Boolean);
  if (top.length === 0) return null;
  return (
    <View style={styles.podium}>
      {top.map((p) => (
        <PodiumSpot
          key={p.id}
          emoji={p.avatar}
          name={p.name}
          value={p.hp.total.toLocaleString()}
          suffix={TIER_BY_KEY[p.tier].icon}
          place={people.indexOf(p) + 1}
          accent={accent}
          isSelf={p.isSelf}
        />
      ))}
    </View>
  );
}

function PersonRow({
  person,
  rank,
  showZone,
  showBand,
}: {
  person: RankedPerson;
  rank: number;
  showZone?: boolean;
  showBand?: boolean;
}) {
  const c = useTheme();
  const styles = useStyles();
  const tier = TIER_BY_KEY[person.tier];
  const bits = [
    `${tier.icon} ${tier.name}`,
    showBand ? AGE_BANDS[person.ageBand].label : null,
    showZone ? ZONE_LABELS[person.zone].replace(' Bengaluru', '') : null,
  ].filter(Boolean);

  return (
    <View style={[styles.row, person.isSelf && styles.rowSelf]}>
      <Text style={styles.rowRank}>{rank <= 3 ? MEDALS[rank - 1] : rank}</Text>
      <Avatar emoji={person.avatar} size={32} />
      <View style={{ flex: 1, marginLeft: spacing.sm }}>
        <Text style={[styles.rowName, person.isSelf && { color: c.primary }]} numberOfLines={1}>
          {person.name}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          {bits.join(' · ')}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.rowHp, person.isSelf && { color: c.primary }]}>
          {person.hp.total.toLocaleString()}
        </Text>
        <Text style={styles.rowSplit}>
          <Text style={{ color: POINTS.heart.color }}>{person.hp.heart}</Text>
          {' · '}
          <Text style={{ color: POINTS.mind.color }}>{person.hp.mind}</Text>
          {' · '}
          <Text style={{ color: POINTS.soul.color }}>{person.hp.soul}</Text>
        </Text>
      </View>
    </View>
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
                      <Text style={{ color: POINTS.heart.color }}>{m.heart}</Text>
                      {' · '}
                      <Text style={{ color: POINTS.mind.color }}>{m.mind}</Text>
                      {' · '}
                      <Text style={{ color: POINTS.soul.color }}>{m.soul}</Text>
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.memberHp}>{m.monthHp.toLocaleString()}</Text>
                    <Text style={styles.memberShare}>{m.sharePct}% of clan</Text>
                  </View>
                </View>
              ))}
              <Text style={styles.clanDetailNote}>
                Clan Points are these added together. Every member's share is their own Health
                Points — nothing is redistributed.
              </Text>
            </>
          ) : (
            <Text style={styles.clanDetailNote}>
              Member breakdowns are only shown for your own clan.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.md },

  meBanner: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  meTop: { flexDirection: 'row', alignItems: 'center' },
  meName: { ...typography.h2, color: colors.text },
  meArea: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  meRanks: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  meRankCol: { flex: 1, alignItems: 'center' },
  meRankDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.border },
  meRankBig: { ...typography.display, fontSize: 34 },
  meRankLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2, textAlign: 'center' },
  rankRow: { flexDirection: 'row', gap: spacing.sm },
  rankCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
  },
  rankEyebrow: { ...typography.label, color: colors.textFaint },
  rankBig: { ...typography.display, fontSize: 40, marginTop: 2 },
  rankSub: { ...typography.tiny, color: colors.textFaint },
  rankCtx: { ...typography.tiny, color: colors.textDim, marginTop: 6, textAlign: 'center' },

  hpCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  hpTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hpTotal: { ...typography.h1, color: colors.text },
  hpUnit: { ...typography.label, color: colors.textFaint, marginTop: 2 },
  tierPip: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  tierPipIcon: { fontSize: 20 },
  tierPipName: { ...typography.captionBold, marginTop: 2 },

  hpBar: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.sm },
  hpBarLabel: { ...typography.tiny, color: colors.textDim, width: 96 },
  hpTrack: { flex: 1, height: 8, borderRadius: radii.pill, backgroundColor: colors.neutral, overflow: 'hidden' },
  hpFill: { height: '100%', borderRadius: radii.pill },
  hpBarValue: { ...typography.captionBold, width: 40, textAlign: 'right' },
  resetNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md, lineHeight: 15 },

  sectionLabel: { ...typography.label, color: colors.textFaint, marginTop: spacing.xl },
  sectionHint: { ...typography.caption, color: colors.textDim, marginTop: 4 },

  filterBlock: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  filterLabel: { ...typography.tiny, color: colors.textFaint, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  chipText: { ...typography.captionBold, color: colors.textDim },
  resetLink: { ...typography.caption, color: colors.primary, marginTop: spacing.md },

  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  empty: { ...typography.caption, color: colors.textFaint, padding: spacing.lg, textAlign: 'center' },

  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.xs },
  rowSelf: { backgroundColor: colors.primary + '14' },
  rowRank: { ...typography.captionBold, color: colors.textFaint, width: 26 },
  rowName: { ...typography.bodyBold, color: colors.text },
  rowSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  rowHp: { ...typography.bodyBold, color: colors.text },
  rowSplit: { ...typography.tiny, marginTop: 2 },
  clanEmoji: { fontSize: 22, width: 32, textAlign: 'center' },

  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, marginTop: spacing.md },
  podiumSpot: { flex: 1, alignItems: 'center' },
  podiumFirst: { marginBottom: 0 },
  podiumMedal: { fontSize: 18 },
  podiumAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    marginTop: 2,
  },
  podiumAvatarFirst: { width: 60, height: 60, borderRadius: 30, borderWidth: 3 },
  podiumEmoji: { fontSize: 22 },
  podiumEmojiFirst: { fontSize: 30 },
  podiumName: { ...typography.tiny, color: colors.text, marginTop: 4, maxWidth: '100%' },
  podiumHp: { ...typography.captionBold, marginTop: 1 },
  podiumTier: { fontSize: 11 },
  podiumBlock: {
    width: '86%',
    borderTopLeftRadius: radii.sm,
    borderTopRightRadius: radii.sm,
    borderWidth: 1,
    marginTop: 4,
  },
  outsideNote: { ...typography.label, color: colors.textFaint, padding: spacing.md, paddingBottom: 0 },
  chaseNote: {
    ...typography.caption,
    color: colors.gold,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  chevron: { color: colors.textFaint },
  clanDetail: {
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  clanDetailHead: { ...typography.label, color: colors.textFaint, marginTop: spacing.md },
  clanDetailNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.sm, lineHeight: 15 },
  memberRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  memberRank: { ...typography.tiny, color: colors.textFaint, width: 18 },
  memberName: { ...typography.captionBold, color: colors.text },
  memberHp: { ...typography.captionBold, color: colors.text },
  memberShare: { ...typography.tiny, color: colors.textFaint },
});
