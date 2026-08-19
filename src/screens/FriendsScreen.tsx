import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/ui';
import { ReactionRow } from '../components/ReactionRow';
import { Fill, fillDelay } from '../components/Fill';
import { ReactionKey, ReactionTally, addReaction, totalReactions } from '../data/reactions';
import { radii, spacing, typography } from '../theme/theme';
import { Palette, pillarInk } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { FRIEND_LINKS, MY_TIME_ZONE } from '../data/mockData';
import { POINTS, POINT_ORDER } from '../data/points';
import {
  CHEER_DAILY_LIMIT,
  FRIEND_CAP,
  FriendLink,
  canCheer,
  consistencyPct,
  dayRelationLabel,
  localClock,
  readFriendDay,
  sortLinks,
} from '../data/friends';

/**
 * Friends & family — see how the people you care about are doing, anywhere.
 *
 * The screen has one rule that shapes every decision on it: **nothing here is
 * ranked**. No positions, no medals, no "you're beating your mother". Sorting
 * is by link state and then loosely by activity, and that ordering is never
 * labelled with a number, because the moment it is, this becomes a leaderboard
 * and starts competing with the clan it was designed to stay out of.
 *
 * The other shaping constraint is timezones. Every card renders the friend's
 * own local clock and judges their day against how much of THEIR day has
 * elapsed — see the long note in data/friends.ts for why an app that skips
 * this quietly tells you your family is failing every single evening.
 */


export default function FriendsScreen() {
  const styles = useStyles();
  const [links, setLinks] = useState<FriendLink[]>(FRIEND_LINKS);
  const [openId, setOpenId] = useState<string | null>(null);

  const now = new Date();
  const sorted = sortLinks(links);
  const linked = sorted.filter((l) => l.state === 'linked');
  const incoming = sorted.filter((l) => l.state === 'invite_received');
  const outgoing = sorted.filter((l) => l.state === 'invite_sent');

  const family = linked.filter((l) => l.kinship === 'family');
  const mates = linked.filter((l) => l.kinship !== 'family');

  const cheer = (id: string) =>
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, cheersSentToday: l.cheersSentToday + 1 } : l))
    );

  // Reactions are local and reset on reload — Phase 1 has no backend, and the
  // cheers above behave the same way. The tally IS the sent-today count, since
  // everything in it was added by this user in this session.
  const [reactions, setReactions] = useState<Record<string, ReactionTally>>({});

  const react = (id: string, key: ReactionKey) =>
    setReactions((prev) => ({ ...prev, [id]: addReaction(prev[id] ?? {}, key) }));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Friends & family</Text>
        <Text style={styles.subtitle}>
          Anywhere in the world. Their points, their day, their clock — nothing here is ranked
          and none of it affects your standings.
        </Text>

        {incoming.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>WAITING ON YOU</Text>
            {incoming.map((l) => (
              <View key={l.id} style={styles.inviteCard}>
                <Avatar emoji={l.avatar} size={40} />
                <View style={styles.inviteBody}>
                  <Text style={styles.inviteName}>{l.nickname}</Text>
                  <Text style={styles.inviteSub}>{l.place} · wants to connect</Text>
                </View>
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={() =>
                    setLinks((prev) =>
                      prev.map((x) => (x.id === l.id ? { ...x, state: 'linked' } : x))
                    )
                  }
                >
                  <Text style={styles.acceptText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.declineBtn}
                  onPress={() => setLinks((prev) => prev.filter((x) => x.id !== l.id))}
                >
                  <Text style={styles.declineText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {/* Family and friends are split into two sections.
            `Kinship` already existed on FriendLink and was cosmetic — a pill on
            the card, nothing more. Grouping by it is still cosmetic: no
            mechanic reads kinship, family is not ranked differently, and
            nothing about the split touches scoring. It's a way to find your
            people in a list, which is what the cap of 20 assumes the list is
            for. If a scoring rule ever keys off kinship, that's the line. */}
        {family.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>FAMILY</Text>
            {family.map((l) => (
              <FriendCard
                key={l.id}
                link={l}
                now={now}
                open={openId === l.id}
                onToggle={() => setOpenId((o) => (o === l.id ? null : l.id))}
                onCheer={() => cheer(l.id)}
                tally={reactions[l.id] ?? {}}
                onReact={(k) => react(l.id, k)}
              />
            ))}
          </>
        )}

        {mates.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>FRIENDS</Text>
            {mates.map((l) => (
              <FriendCard
                key={l.id}
                link={l}
                now={now}
                open={openId === l.id}
                onToggle={() => setOpenId((o) => (o === l.id ? null : l.id))}
                onCheer={() => cheer(l.id)}
                tally={reactions[l.id] ?? {}}
                onReact={(k) => react(l.id, k)}
              />
            ))}
          </>
        )}

        {outgoing.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>INVITED</Text>
            {outgoing.map((l) => (
              <View key={l.id} style={styles.pendingRow}>
                <Avatar emoji={l.avatar} size={32} />
                <Text style={styles.pendingName}>{l.nickname}</Text>
                <Text style={styles.pendingSub}>{l.place}</Text>
                <Text style={styles.pendingTag}>Waiting</Text>
              </View>
            ))}
          </>
        )}

        <TouchableOpacity style={styles.addBtn}>
          <Text style={styles.addText}>+ Invite someone</Text>
        </TouchableOpacity>
        <Text style={styles.capNote}>
          {linked.length} of {FRIEND_CAP}. Both people have to agree, and either can disconnect at
          any time — no notice, no cooldown.
        </Text>

        <View style={styles.privacyCard}>
          <Text style={styles.privacyTitle}>🔒 What they can see</Text>
          <Text style={styles.privacyBody}>
            Your nickname, your points, your streak and your city. That's all.{'\n\n'}
            Not your real name, your area, your weight or height, or anything your watch records.
            Disconnecting stops it immediately and removes what was shared.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * One friend's day.
 *
 * The local-clock line is doing the heavy lifting and is not decoration: "12 HP"
 * next to "6:40 AM local" is a completely different fact from "12 HP" next to
 * "9:15 PM local", and without the clock the reader supplies their own — always
 * wrongly, always uncharitably.
 */
function FriendCard({
  link,
  now,
  open,
  onToggle,
  onCheer,
  tally,
  onReact,
}: {
  link: FriendLink;
  now: Date;
  open: boolean;
  onToggle: () => void;
  onCheer: () => void;
  tally: ReactionTally;
  onReact: (key: ReactionKey) => void;
}) {
  const c = useTheme();
  const styles = useStyles();
  const day = readFriendDay(link, MY_TIME_ZONE, now);
  const cheerable = canCheer(link);
  const pct = Math.max(0, Math.min(1, day.progress));

  const paceColor =
    day.pace === 'done'
      ? c.primary
      : day.pace === 'ahead'
      ? c.electric
      : day.pace === 'behind'
      ? c.textDim
      : c.accent;

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={onToggle} activeOpacity={0.7} style={styles.cardHead}>
        <Avatar emoji={link.avatar} size={44} />

        <View style={styles.cardIdent}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{link.nickname}</Text>
            {link.kinship === 'family' && <Text style={styles.kinTag}>family</Text>}
          </View>
          {/* The clock, and the date relation. "Already on tomorrow" prevents a
              whole class of confusion when two people discuss "yesterday". */}
          <Text style={styles.clockLine}>
            {link.place} · {localClock(link.timeZone, now)} local
            {day.relation !== 'same' ? ` · ${dayRelationLabel(day.relation)}` : ''}
          </Text>
        </View>

        <View style={styles.totalWrap}>
          <Text style={styles.total}>{link.today.total}</Text>
          <Text style={styles.totalUnit}>HP</Text>
        </View>
      </TouchableOpacity>

      {/* Progress against their own target, with a marker showing how far
          through their day they are. The gap between bar and marker IS the
          pace judgement, shown rather than asserted. */}
      <View style={styles.track}>
        <Fill progress={pct} color={paceColor} style={styles.fill} />
        <View style={[styles.nowMark, { left: `${day.dayProgress * 100}%` }]} />
      </View>

      <View style={styles.metaRow}>
        <Text style={[styles.pace, { color: paceColor }]}>{day.paceLabel}</Text>
        <Text style={styles.metaDim}>
          {link.today.total} / {link.targetToday} · 🔥 {link.currentStreak}
        </Text>
      </View>

      {open && (
        <View style={styles.body}>
          {POINT_ORDER.map((k, i) => {
            const meta = POINTS[k];
            const share = link.today.total ? (link.today[k] / link.today.total) * 100 : 0;
            return (
              <View key={k} style={styles.pillarRow}>
                <Text style={styles.pillarLabel}>
                  {meta.icon} {meta.name}
                </Text>
                <View style={styles.pillarTrack}>
                  <Fill
                    progress={share / 100}
                    color={c[k]}
                    style={styles.pillarFill}
                    delay={fillDelay(i)}
                  />
                </View>
                <Text style={[styles.pillarValue, { color: pillarInk(k, c) }]}>{link.today[k]}</Text>
              </View>
            );
          })}

          {/* Consistency, not points, is the comparable number across ages and
              countries — and it's the behaviour worth reinforcing anyway. */}
          <View style={styles.consistencyRow}>
            <Text style={styles.consistencyPct}>{consistencyPct(link)}%</Text>
            <Text style={styles.consistencyLabel}>
              of their days hit target this month{'\n'}
              <Text style={styles.consistencyDim}>
                {link.perfectDays} of {link.daysElapsed} days
              </Text>
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.cheerBtn, !cheerable.allowed && styles.cheerBtnOff]}
            disabled={!cheerable.allowed}
            onPress={onCheer}
          >
            <Text style={[styles.cheerText, !cheerable.allowed && styles.cheerTextOff]}>
              {cheerable.allowed
                ? `👏 Cheer ${link.nickname}`
                : cheerable.reason}
            </Text>
          </TouchableOpacity>
          {cheerable.allowed && link.cheersSentToday > 0 && (
            <Text style={styles.cheerCount}>
              {link.cheersSentToday} of {CHEER_DAILY_LIMIT} sent today
            </Text>
          )}

          {/* Reactions sit under the cheer, inside the same disclosure. A
              reaction is lighter than a cheer — it lands on their day rather
              than pinging them — so it reads second. */}
          <View style={styles.reactWrap}>
            <ReactionRow
              tally={tally}
              sentToday={totalReactions(tally)}
              connected={link.state === 'linked'}
              onReact={onReact}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },

  title: { ...typography.h1, color: colors.text },
  subtitle: {
    ...typography.caption,
    color: colors.textDim,
    marginTop: spacing.xs,
    lineHeight: 18,
  },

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
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center' },
  cardIdent: { flex: 1, marginLeft: spacing.md },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.bodyBold, color: colors.text },
  kinTag: {
    ...typography.tiny,
    color: colors.hype,
    backgroundColor: colors.hype + '22',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  clockLine: { ...typography.tiny, color: colors.textFaint, marginTop: 3, fontWeight: '400' },

  totalWrap: { alignItems: 'flex-end' },
  total: { ...typography.h2, color: colors.health },
  totalUnit: { ...typography.tiny, color: colors.textFaint, marginTop: -2 },

  track: {
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    marginTop: spacing.md,
    overflow: 'visible',
    justifyContent: 'center',
  },
  fill: { height: 8, borderRadius: radii.pill, position: 'absolute', left: 0 },
  /** Where their day is. Sits above the bar so it reads as a goalpost. */
  nowMark: {
    position: 'absolute',
    width: 2,
    height: 14,
    backgroundColor: colors.textDim,
    borderRadius: 1,
  },

  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  pace: { ...typography.tiny },
  metaDim: { ...typography.tiny, color: colors.textFaint, fontWeight: '400' },

  body: { marginTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.lg },

  pillarRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  pillarLabel: { ...typography.tiny, color: colors.textDim, width: 104, fontWeight: '400' },
  pillarTrack: {
    flex: 1,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginHorizontal: spacing.sm,
  },
  pillarFill: { height: '100%', borderRadius: radii.pill },
  pillarValue: { ...typography.captionBold, width: 30, textAlign: 'right' },

  consistencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
  },
  consistencyPct: { ...typography.h2, color: colors.primary },
  consistencyLabel: { ...typography.tiny, color: colors.textDim, flex: 1, fontWeight: '400', lineHeight: 15 },
  consistencyDim: { color: colors.textFaint },

  cheerBtn: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.primary + '22',
    borderWidth: 1,
    borderColor: colors.primary + '66',
    alignItems: 'center',
  },
  cheerBtnOff: { backgroundColor: 'transparent', borderColor: colors.border },
  cheerText: { ...typography.captionBold, color: colors.primary },
  cheerTextOff: { color: colors.textFaint, fontWeight: '400' },
  cheerCount: { ...typography.tiny, color: colors.textFaint, textAlign: 'center', marginTop: 6, fontWeight: '400' },
  reactWrap: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.primary + '55',
    marginBottom: spacing.sm,
  },
  inviteBody: { flex: 1 },
  inviteName: { ...typography.bodyBold, color: colors.text },
  inviteSub: { ...typography.tiny, color: colors.textFaint, fontWeight: '400', marginTop: 2 },
  acceptBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  acceptText: { ...typography.tiny, color: colors.bg },
  declineBtn: { paddingHorizontal: spacing.sm, paddingVertical: 6 },
  declineText: { color: colors.textFaint, fontSize: 15 },

  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  pendingName: { ...typography.captionBold, color: colors.textDim },
  pendingSub: { ...typography.tiny, color: colors.textFaint, flex: 1, fontWeight: '400' },
  pendingTag: { ...typography.tiny, color: colors.textFaint, fontWeight: '400' },

  addBtn: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  addText: { ...typography.captionBold, color: colors.textDim },
  capNote: {
    ...typography.tiny,
    color: colors.textFaint,
    textAlign: 'center',
    marginTop: spacing.sm,
    fontWeight: '400',
    lineHeight: 15,
  },

  privacyCard: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  privacyTitle: { ...typography.captionBold, color: colors.text },
  privacyBody: {
    ...typography.tiny,
    color: colors.textDim,
    fontWeight: '400',
    lineHeight: 16,
    marginTop: spacing.sm,
  },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
