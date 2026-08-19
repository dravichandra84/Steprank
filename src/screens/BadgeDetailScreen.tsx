
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer } from '../components/ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { RARITY } from '../data/badges';
import { myBadgeById } from '../data/mockData';
import { POINTS } from '../data/points';
import { Fill } from '../components/Fill';
import { TodayStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<TodayStackParamList, 'BadgeDetail'>;

/**
 * One badge, in full.
 *
 * ── WHAT THIS SCREEN IS FOR ───────────────────────────────────────────────
 * A locked badge you can see but can't work out how to earn is a locked box,
 * and locked boxes demotivate. So the hero answer here is "how do I get this",
 * spelled out as steps — not a one-line requirement you have to decode.
 *
 * Shape borrowed from the apps that have already solved this:
 *
 *   Apple Fitness  → big centred medal, name, plain-language earn condition,
 *                    and the date on earned awards. The medal IS the screen.
 *   Fitbit         → an explicit "how to earn it" block on every trophy.
 *   Strava         → "held by X%" rarity, which turns a private tick into a
 *                    social fact worth screenshotting.
 *   Duolingo       → distance-to-go framing rather than raw progress, so the
 *                    next action is always obvious.
 *
 * It previously read from a superseded 7-badge list in mockData whose IDs no
 * longer existed, so every lookup missed and the screen rendered blank.
 * ──────────────────────────────────────────────────────────────────────────
 */

export default function BadgeDetailScreen({ route }: Props) {
  const c = useTheme();
  const styles = useStyles();
  const badge = myBadgeById(route.params.badgeId);

  // Defensive: a bad ID should say so, not render an empty screen.
  if (!badge) {
    return (
      <ScreenContainer>
        <View style={styles.missing}>
          <Text style={styles.missingIcon}>🧭</Text>
          <Text style={styles.missingText}>That badge no longer exists.</Text>
        </View>
      </ScreenContainer>
    );
  }

  const rarity = RARITY[badge.rarity];
  const pct = Math.min(1, badge.progress / badge.target);
  const remaining = Math.max(0, badge.target - badge.progress);
  const pillar = badge.pillar === 'all' ? null : POINTS[badge.pillar];

  const share = () => {
    Share.share({
      message: badge.earned
        ? `${badge.icon} I earned "${badge.name}" on StepRank — only ${badge.heldByPct}% of people have it.`
        : `${badge.icon} Chasing "${badge.name}" on StepRank — ${badge.progress}/${badge.target} ${badge.unit}.`,
    });
  };

  return (
    <ScreenContainer>
      {/* ── HERO ─────────────────────────────────────────────────────────
          Apple Fitness gives the medal the whole top of the screen. Locked
          badges show the icon dimmed rather than hidden — you should always
          be able to see what you're working toward. */}
      <View style={styles.hero}>
        <View
          style={[
            styles.medallion,
            badge.earned
              ? { borderColor: rarity.color, backgroundColor: rarity.color + '1F' }
              : { borderColor: c.border, backgroundColor: c.surface },
          ]}
        >
          <Text style={[styles.medalIcon, !badge.earned && styles.medalIconLocked]}>
            {badge.icon}
          </Text>
        </View>

        <View style={[styles.rarityPill, { borderColor: rarity.color }]}>
          <Text style={[styles.rarityText, { color: rarity.color }]}>{rarity.label}</Text>
        </View>

        <Text style={styles.name}>{badge.name}</Text>
        <Text style={styles.flavour}>{badge.flavour}</Text>
      </View>

      {/* ── STATUS ───────────────────────────────────────────────────────
          Earned shows the date, the way an award should. Locked shows what's
          left to do, framed as distance-to-go rather than a bare fraction. */}
      {badge.earned ? (
        <View style={[styles.statusCard, { borderColor: rarity.color + '66' }]}>
          <Text style={[styles.statusHead, { color: rarity.color }]}>✓ Earned</Text>
          {badge.earnedOn && <Text style={styles.statusSub}>on {badge.earnedOn}</Text>}
        </View>
      ) : (
        <View style={styles.statusCard}>
          <View style={styles.progressTop}>
            <Text style={styles.statusHead}>
              {remaining.toLocaleString()} {badge.unit || 'to go'}
            </Text>
            <Text style={styles.progressPct}>{Math.round(pct * 100)}%</Text>
          </View>
          <View style={styles.track}>
            <Fill progress={pct} color={rarity.color} style={styles.fill} minPct={2} />
          </View>
          <Text style={styles.statusSub}>
            {badge.progress.toLocaleString()} of {badge.target.toLocaleString()}{' '}
            {badge.unit || 'complete'}
          </Text>
        </View>
      )}

      {/* ── HOW TO EARN IT ───────────────────────────────────────────────
          The reason this screen exists. Numbered, concrete, and written as
          things you do rather than conditions that are met. */}
      <Text style={styles.sectionLabel}>HOW TO EARN IT</Text>
      <View style={styles.card}>
        {badge.howTo.map((step, i) => (
          <View key={i} style={[styles.step, i === badge.howTo.length - 1 && styles.stepLast]}>
            <View style={[styles.stepNum, { borderColor: rarity.color }]}>
              <Text style={[styles.stepNumText, { color: rarity.color }]}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      {badge.tip && (
        <View style={styles.tipCard}>
          <Text style={styles.tipIcon}>💡</Text>
          <Text style={styles.tipText}>{badge.tip}</Text>
        </View>
      )}

      {/* ── FACTS ────────────────────────────────────────────────────────
          "Held by 3%" is Strava's trick: it turns a private tick into a
          social fact, and it's what makes a rare badge feel rare. */}
      <Text style={styles.sectionLabel}>DETAILS</Text>
      <View style={styles.card}>
        <Fact label="Rarity" value={`${rarity.label} · ${rarity.tagline}`} color={rarity.color} />
        <Fact
          label="Held by"
          value={`${badge.heldByPct}% of members`}
          color={badge.heldByPct < 5 ? c.gold : c.text}
        />
        <Fact
          label="Counts toward"
          value={pillar ? `${pillar.icon} ${pillar.name}` : '⚡ All three pillars'}
          color={badge.pillar === 'all' ? c.health : c[badge.pillar]}
        />
        <Fact
          label="Earned"
          value={badge.scope === 'community' ? '👥 With other people' : '🧍 On your own'}
          color={c.text}
          last
        />
      </View>

      {badge.scope === 'community' && !badge.earned && (
        <Text style={styles.communityNote}>
          This one needs other people — you can't complete the collection alone.
        </Text>
      )}

      <TouchableOpacity style={[styles.shareBtn, { backgroundColor: rarity.color }]} onPress={share}>
        <Text style={styles.shareBtnText}>
          {badge.earned ? 'Share this badge' : 'Share the chase'}
        </Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

function Fact({
  label,
  value,
  color,
  last,
}: {
  label: string;
  value: string;
  color: string;
  last?: boolean;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.factRow, !last && styles.factBorder]}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={[styles.factValue, { color }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.xl },
  medallion: {
    width: 116,
    height: 116,
    borderRadius: radii.pill,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  medalIcon: { fontSize: 52 },
  medalIconLocked: { opacity: 0.35 },
  rarityPill: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    marginBottom: spacing.sm,
  },
  rarityText: { ...typography.label },
  name: { ...typography.h1, color: colors.text, textAlign: 'center' },
  flavour: {
    ...typography.body,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    fontStyle: 'italic',
  },

  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  statusHead: { ...typography.h3, color: colors.text },
  statusSub: { ...typography.caption, color: colors.textDim, marginTop: spacing.xs },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  progressPct: { ...typography.captionBold, color: colors.textDim },
  track: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radii.pill },

  sectionLabel: {
    ...typography.label,
    color: colors.textFaint,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },

  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  stepLast: { borderBottomWidth: 0 },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  stepNumText: { ...typography.tiny },
  stepText: { ...typography.body, color: colors.text, flex: 1, lineHeight: 21 },

  tipCard: {
    flexDirection: 'row',
    backgroundColor: colors.health + '14',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.health + '3D',
    padding: spacing.md,
    marginTop: spacing.md,
  },
  tipIcon: { fontSize: 16, marginRight: spacing.sm },
  tipText: { ...typography.caption, color: colors.text, flex: 1, lineHeight: 19 },

  factRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  factBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  factLabel: { ...typography.caption, color: colors.textDim },
  factValue: { ...typography.captionBold, textAlign: 'right', flexShrink: 1 },

  communityNote: {
    ...typography.caption,
    color: colors.textFaint,
    marginTop: spacing.md,
    textAlign: 'center',
  },

  shareBtn: {
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  shareBtnText: { ...typography.bodyBold, color: colors.bg },

  missing: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm },
  missingIcon: { fontSize: 40 },
  missingText: { ...typography.body, color: colors.textDim },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
