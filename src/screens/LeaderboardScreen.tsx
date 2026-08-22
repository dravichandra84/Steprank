import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, NeonOrbs } from '../components/ui';
import { MEDALS, Podium } from '../components/Podium';
import { Fill, fillDelay } from '../components/Fill';
import { Collapsible } from '../components/Collapsible';
import { LevelBackdrop } from '../components/LevelHeader';
import { radii, spacing, typography } from '../theme/theme';
import { Palette, pillarInk } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import {
  ALL_STARS,
  MY_AGE_BAND,
  MONTH_MOMENTUM,
  MY_HEALTH,
  MY_TIER,
  RankedPerson,
  YEAR_HP,
  myAgeBandRank,
  zonePeopleByBand,
} from '../data/mockData';
import { TIERS, daysUntilMonthReset, daysUntilTierReset, ladderColor } from '../data/tiers';
import { HEALTH, POINTS, POINT_ORDER } from '../data/points';
import { AGE_BANDS, AGE_BAND_ORDER } from '../data/ageTargets';
import { useApp } from '../context/AppContext';
import { displayName } from '../data/identity';
import { AgeBand, Zone, ZONE_LABELS } from '../types';

const ZONES: Zone[] = ['north', 'east', 'south', 'west'];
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


export default function LeaderboardScreen() {
  const c = useTheme();
  const myTierColor = ladderColor(MY_TIER.key, c);
  const styles = useStyles();
  const { profile } = useApp();
  const homeZone: Zone = profile?.zone ?? 'south';

  const [viewZone, setViewZone] = useState<Zone>(homeZone);
  const [viewBand, setViewBand] = useState<AgeBand>(MY_AGE_BAND);

  const mine = myAgeBandRank(homeZone, MY_AGE_BAND);
  const board = zonePeopleByBand(viewZone, viewBand);
  const isDefaultView = viewZone === homeZone && viewBand === MY_AGE_BAND;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <NeonOrbs />
      <LevelBackdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroHead}>
          <Text style={styles.title}>Area Rank</Text>
          <View style={styles.livePill}>
            <View style={[styles.liveDot, { backgroundColor: c.primary }]} />
            <Text style={styles.liveText}>Live month</Text>
          </View>
        </View>
        <Text style={styles.heroHint}>
          Top of your area and age group. Same points scale for every age — a good day is 100 HP.
        </Text>
        <View style={styles.timerCard}>
          <Text style={styles.timerEyebrow}>Month resets in</Text>
          <Text style={styles.timerValue}>{daysUntilMonthReset()}d</Text>
        </View>

        {/* ── 1. WHO YOU ARE, AND WHERE YOU STAND ─────────────────────
            One banner, not two anonymous cards.

            This used to be a pair of tiles reading "YOU · #7" and "CLAN · #6".
            Both labels were placeholders for information the app already has:
            the user's nickname and avatar are on every leaderboard row below,
            so the one place they were missing was the row describing the
            reader. A rank is also more legible attached to a name than floating
            under the word "you". */}
        <View style={[styles.meBanner, { borderColor: myTierColor + '55' }]}>
          <View style={styles.meTop}>
            <Avatar emoji={profile?.avatar ?? '🏃'} size={48} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={styles.meName}>{displayName(profile)}</Text>
              <Text style={styles.meArea}>
                {AGE_BANDS[MY_AGE_BAND].label} · {ZONE_LABELS[homeZone].replace(' Bengaluru', '')}
              </Text>
            </View>
            <View style={[styles.tierPip, { borderColor: myTierColor, backgroundColor: myTierColor + '22' }]}>
              <Text style={styles.tierPipIcon}>{MY_TIER.icon}</Text>
              <Text style={[styles.tierPipName, { color: myTierColor }]}>{MY_TIER.name}</Text>
            </View>
          </View>

          {/* Rank and points, side by side, because they are the same fact
              twice: the points are what earned the rank. As two cards the tier
              pip had to be drawn on both to keep each one legible on its own —
              a duplicated badge is a reliable sign that two things were always
              one thing. */}
          <View style={styles.meRanks}>
            <View style={styles.meRankCol}>
              {/* No rank yet is a real state — you've just moved area. Say
                  that, rather than printing an impossible "#0". */}
              <Text style={[styles.meRankBig, { color: myTierColor }]}>
                {mine.rank === null ? '—' : `#${mine.rank}`}
              </Text>
              <Text style={styles.meRankLabel}>
                {mine.rank === null ? 'new here' : `your rank · of ${mine.total}`}
              </Text>
            </View>
            <View style={styles.meRankDivider} />
            <View style={styles.meRankCol}>
              <Text style={styles.meRankBig}>{MY_HEALTH.total.toLocaleString()}</Text>
              <Text style={styles.meRankLabel}>{HEALTH.icon} HP this month</Text>
            </View>
          </View>

          {/* Month-over-month, measured per DAY — the current month is nearly
              always partial, so comparing totals reports the calendar rather
              than the person. Only gains render: a down month shows nothing at
              all, not a grey arrow. See monthMomentum(). */}
          {MONTH_MOMENTUM.improving && (
            <Text style={styles.momentum}>
              <Text style={{ color: c.primary }}>↑ {MONTH_MOMENTUM.deltaPct}%</Text> a day on last
              month
            </Text>
          )}

          <View style={styles.meSplit}>
            {POINT_ORDER.map((k, i) => {
              const meta = POINTS[k];
              const pct = MY_HEALTH.total ? (MY_HEALTH[k] / MY_HEALTH.total) * 100 : 0;
              return (
                <View key={k} style={styles.hpBar}>
                  <Text style={styles.hpBarLabel}>
                    {meta.icon} {meta.name}
                  </Text>
                  <View style={styles.hpTrack}>
                    <Fill
                      progress={pct / 100}
                      color={c[k]}
                      style={styles.hpFill}
                      delay={fillDelay(i)}
                    />
                  </View>
                  <Text style={[styles.hpBarValue, { color: pillarInk(k, c) }]}>{MY_HEALTH[k]}</Text>
                </View>
              );
            })}
          </View>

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

            <View style={styles.listHead}>
              <Text style={styles.listCol}>#</Text>
              <Text style={[styles.listCol, { flex: 1 }]}>Player</Text>
              <Text style={styles.listCol}>Tier</Text>
              <Text style={styles.listCol}>HP</Text>
            </View>
            <View style={styles.listStack}>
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
        {/* All Stars is the city-wide board, so it wears gold throughout —
            step blocks, values and the section's Collapsible. It is the same
            shape as the board above it, and without a colour of its own the
            two read as one long list. */}
        <PersonPodium people={ALL_STARS} accent={c.gold} />
        <View style={styles.listStack}>
          {ALL_STARS.slice(3, 8).map((p, i) => (
            <PersonRow key={p.id} person={p} rank={i + 4} showZone showBand />
          ))}
        </View>
        <Collapsible icon="⭐" eyebrow="MORE" title="Full All Stars top 20" accent={c.gold}>
          {ALL_STARS.slice(8, 20).map((p, i) => (
            <PersonRow key={p.id} person={p} rank={i + 9} showZone showBand />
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
/** Adapts ranked people onto the shared Podium. */
function PersonPodium({ people, accent }: { people: RankedPerson[]; accent?: string }) {
  return (
    <Podium
      accent={accent}
      entries={people.slice(0, 3).map((p) => ({
        id: p.id,
        emoji: p.avatar,
        name: p.name,
        value: p.hp.total.toLocaleString(),
        suffix: TIER_BY_KEY[p.tier].icon,
        isSelf: p.isSelf,
      }))}
    />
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
      {person.isSelf ? <View style={[styles.rowGlow, { backgroundColor: c.primary }]} /> : null}
      <Text style={[styles.rowRank, person.isSelf && { color: c.primary }]}>
        {rank <= 3 ? MEDALS[rank - 1] : rank}
      </Text>
      <Avatar emoji={person.avatar} size={40} />
      <View style={{ flex: 1, marginLeft: spacing.sm }}>
        <Text style={[styles.rowName, person.isSelf && { color: c.primary }]} numberOfLines={1}>
          {person.isSelf ? 'You' : person.name}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          {bits.join(' · ')}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={styles.tierChip}>
          <Text style={styles.tierChipText}>{tier.name}</Text>
        </View>
        <Text style={[styles.rowHp, person.isSelf && { color: c.primary }]}>
          {person.hp.total.toLocaleString()}
        </Text>
      </View>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { ...typography.h1, color: colors.text, textTransform: 'uppercase', flex: 1, marginRight: spacing.sm },
  heroHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface + 'D9',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { ...typography.label, color: colors.text, letterSpacing: 0.8 },
  heroHint: { ...typography.body, color: colors.textDim, marginBottom: spacing.md },
  timerCard: {
    backgroundColor: colors.surfaceHigh + 'CC',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  timerEyebrow: { ...typography.label, color: colors.textFaint },
  timerValue: { ...typography.h2, color: colors.text, marginTop: 4 },

  meBanner: {
    backgroundColor: colors.surface + 'D9',
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 20,
    marginBottom: spacing.lg,
  },
  meTop: { flexDirection: 'row', alignItems: 'center' },
  meName: { ...typography.h2, color: colors.text },
  meArea: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  meRankDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.border },
  momentum: { ...typography.caption, color: colors.textDim, marginTop: spacing.md },
  meSplit: { marginTop: spacing.lg, gap: spacing.sm },
  meRanks: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  meRankCol: { flex: 1, alignItems: 'center' },
  // An explicit colour, not an inherited one: this had none, so it fell back to
  // the platform default and only looked right by luck of the surface behind it.
  meRankBig: { ...typography.display, fontSize: 34, color: colors.text },
  // textDim (7.5:1), not textFaint (3.8:1). This is an 11px bold label carrying
  // the unit for the number above it — at 3.8:1 "HP this month" dissolved into
  // the card and the 2,115 read as a number with no name.
  meRankLabel: { ...typography.caption, color: colors.textDim, marginTop: 4, textAlign: 'center' },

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

  listHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceHigh,
    gap: spacing.sm,
  },
  listCol: { ...typography.label, color: colors.textFaint },
  listStack: { marginTop: spacing.sm, gap: 4 },
  listCard: {
    backgroundColor: colors.surface + 'D9',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  empty: { ...typography.caption, color: colors.textFaint, padding: spacing.lg, textAlign: 'center' },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface + '80',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  rowSelf: {
    backgroundColor: colors.surface,
    borderColor: colors.primary + '66',
  },
  rowGlow: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
  rowRank: { ...typography.h3, color: colors.textFaint, width: 28, textAlign: 'center' },
  rowName: { ...typography.bodyBold, color: colors.text },
  rowSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  rowHp: { ...typography.bodyBold, color: colors.text, marginTop: 4 },
  tierChip: {
    backgroundColor: colors.surfaceHigh,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tierChipText: { ...typography.label, color: colors.textDim, fontSize: 10 },

  outsideNote: { ...typography.label, color: colors.textFaint, padding: spacing.md, paddingBottom: 0 },
  chaseNote: {
    ...typography.caption,
    color: colors.gold,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
