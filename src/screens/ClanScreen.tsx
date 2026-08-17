import { useState, useMemo } from 'react';
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Avatar, Card, ProgressBar, ScreenContainer, SectionTitle } from '../components/ui';
import { Collapsible } from '../components/Collapsible';
import { EventCard } from '../components/EventCard';
import { LevelBackdrop } from '../components/LevelHeader';
import { ReactionRow } from '../components/ReactionRow';
import { ReactionTally, addReaction, totalReactions } from '../data/reactions';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { useTheme } from '../theme/ThemeContext';
import { ACTIVE_DAYS_THIS_MONTH, EVENTS, MY_CLAN, MY_CLAN_MEMBERS, MY_CLAN_RANK, STREAK, ZONE_COMMUNITIES } from '../data/mockData';
import { multiplierFor } from '../data/multiplier';
import {
  AUDIENCE_META,
  COMMUNITY_MEMBER_CAP,
  CLAN_WORD,
  ROLE_META,
  canCreateEvent,
  canPromote,
  canRemoveMember,
  communityScore,
  joinWebLinkFor,
} from '../data/community';


/** Colour follows the clock; layout and type stay static. */
function useStyles() {
  const c = useTheme();
  return useMemo(() => makeStyles(c), [c]);
}

export default function ClanScreen() {
  const c = useTheme();
  const styles = useStyles();
  const mult = multiplierFor(ACTIVE_DAYS_THIS_MONTH, STREAK.current);
  const [showQr, setShowQr] = useState(false);

  // Local and non-persisted, same as everything else interactive in Phase 1.
  const [openMember, setOpenMember] = useState<string | null>(null);
  const [reactions, setReactions] = useState<Record<string, ReactionTally>>({});

  const me = MY_CLAN_MEMBERS.find((m) => m.id === 'self')!;
  const myRole = me.role;
  const avgHp = communityScore(MY_CLAN);
  const joinLink = joinWebLinkFor(MY_CLAN.joinCode);

  const shareInvite = async () => {
    await Share.share({
      message: `Join ${MY_CLAN.name} on StepRank — we're a ${CLAN_WORD.toLowerCase()} in ${MY_CLAN.areaName}.\n\nCode: ${MY_CLAN.joinCode}\n${joinLink}`,
    });
  };

  const handleRemove = (memberId: string) => {
    const target = MY_CLAN_MEMBERS.find((m) => m.id === memberId)!;
    const check = canRemoveMember(me, target);
    if (!check.allowed) {
      Alert.alert('Can’t remove', check.reason!);
      return;
    }
    Alert.alert(
      `Remove ${target.name}?`,
      'They keep every Health Point they earned. Removing them will not change your ranking — the average is worked out from the largest your roster has been this month.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive' }]
    );
  };

  const handlePromote = (memberId: string) => {
    const target = MY_CLAN_MEMBERS.find((m) => m.id === memberId)!;
    const check = canPromote(me, target);
    Alert.alert(
      check.allowed ? `Make ${target.name} an admin?` : 'Can’t promote',
      check.allowed
        ? 'Admins can invite people, remove members and create events. They can’t remove you or other admins.'
        : check.reason!,
      check.allowed
        ? [{ text: 'Cancel', style: 'cancel' }, { text: 'Make admin' }]
        : [{ text: 'OK' }]
    );
  };

  const eventCheck = canCreateEvent(myRole);

  return (
    <ScreenContainer backdrop={<LevelBackdrop />}>
      <Text style={styles.title}>{MY_CLAN.name}</Text>
      <Text style={styles.subtitle}>
        {MY_CLAN.emoji} {MY_CLAN.areaName} · {MY_CLAN.pincode}
      </Text>

      {/* Standing */}
      <Card style={styles.headline}>
        <View style={styles.headlineRow}>
          <View>
            <Text style={styles.rank}>#{MY_CLAN_RANK}</Text>
            <Text style={styles.rankSub}>of {ZONE_COMMUNITIES.length} nearby</Text>
          </View>
          <View style={styles.divider} />
          <View>
            <Text style={styles.rank}>{avgHp}</Text>
            <Text style={styles.rankSub}>avg HP per member</Text>
          </View>
          <View style={styles.divider} />
          <View>
            <Text style={styles.rank}>
              {MY_CLAN.memberCount}
              <Text style={styles.rankCap}>/{COMMUNITY_MEMBER_CAP}</Text>
            </Text>
            <Text style={styles.rankSub}>members</Text>
          </View>
        </View>
        <Text style={styles.note}>
          Ranked on Health Points per member, so a bigger {CLAN_WORD.toLowerCase()} has no
          built-in advantage.
        </Text>
      </Card>

      {/* Invite — the growth surface, so it sits high and needs no explanation. */}
      <SectionTitle>Invite</SectionTitle>
      <Card style={{ alignItems: 'center' }}>
        {showQr ? (
          <View style={styles.qrBox}>
            <QRCode value={joinLink} size={180} backgroundColor="#FFFFFF" color="#0A0A12" />
          </View>
        ) : (
          <TouchableOpacity style={styles.qrPlaceholder} onPress={() => setShowQr(true)}>
            <Text style={styles.qrPlaceholderIcon}>▦</Text>
            <Text style={styles.qrPlaceholderText}>Show QR code</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.joinCode}>{MY_CLAN.joinCode}</Text>
        <Text style={styles.note}>
          Anyone in {MY_CLAN.pincode} can scan this or type the code. Members from other
          pincodes can’t join — start one there instead.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={shareInvite}>
          <Text style={styles.primaryBtnText}>Share invite</Text>
        </TouchableOpacity>
      </Card>

      {/* Consistency */}
      <SectionTitle>Your multiplier</SectionTitle>
      <Card>
        <View style={styles.multRow}>
          <Text style={styles.multEmoji}>{mult.emoji}</Text>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={styles.multLabel}>{mult.label}</Text>
            <Text style={styles.note}>
              {mult.streakDays}-day streak · {mult.activeDays} active days
            </Text>
          </View>
          <Text style={styles.multValue}>{mult.value.toFixed(1)}×</Text>
        </View>
        <View style={{ marginTop: spacing.md }}>
          <ProgressBar progress={mult.value - 1} color={c.sweat} />
        </View>
        <Text style={styles.note}>{mult.nextStep}.</Text>
      </Card>

      {/* Members */}
      <SectionTitle>Members</SectionTitle>
      <Card style={{ padding: 0 }}>
        {MY_CLAN_MEMBERS.map((m, i) => {
          const isMe = m.id === 'self';
          const open = openMember === m.id;
          const tally = reactions[m.id] ?? {};
          return (
            <View
              key={m.id}
              style={[i !== MY_CLAN_MEMBERS.length - 1 && styles.memberBorder]}
            >
              <View style={styles.memberRow}>
                {/* Tapping a member opens their reactions. You can't react to
                    yourself, so your own row stays inert. */}
                <TouchableOpacity
                  style={styles.memberMain}
                  disabled={isMe}
                  onPress={() => setOpenMember((o) => (o === m.id ? null : m.id))}
                  activeOpacity={0.7}
                >
                  <Avatar emoji={m.avatar} size={34} />
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={styles.memberName}>
                      {m.name}
                      {ROLE_META[m.role].icon ? ` ${ROLE_META[m.role].icon}` : ''}
                    </Text>
                    <Text style={styles.memberSub}>
                      {m.monthHp} HP · {m.activeDays} active days
                      {totalReactions(tally) > 0 ? ` · ${totalReactions(tally)} reactions` : ''}
                    </Text>
                  </View>
                </TouchableOpacity>

                {myRole === 'owner' && m.role === 'member' && (
                  <TouchableOpacity onPress={() => handlePromote(m.id)}>
                    <Text style={styles.memberAction}>Make admin</Text>
                  </TouchableOpacity>
                )}
                {canRemoveMember(me, m).allowed && (
                  <TouchableOpacity
                    onPress={() => handleRemove(m.id)}
                    style={{ marginLeft: spacing.md }}
                  >
                    <Text style={styles.memberRemove}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>

              {open && !isMe && (
                <View style={styles.memberReactions}>
                  <ReactionRow
                    tally={tally}
                    sentToday={totalReactions(tally)}
                    onReact={(k) =>
                      setReactions((prev) => ({ ...prev, [m.id]: addReaction(prev[m.id] ?? {}, k) }))
                    }
                  />
                </View>
              )}
            </View>
          );
        })}
      </Card>
      <Text style={styles.capNote}>
        One owner ({ROLE_META.owner.icon} the person who created it, who can’t be removed).
        The owner appoints admins {ROLE_META.admin.icon} — they invite, remove members and
        create events, but can’t remove each other.
      </Text>

      {/* Events */}
      <SectionTitle>Events</SectionTitle>
      {!eventCheck.allowed && <Text style={styles.capNote}>{eventCheck.reason}</Text>}
      {eventCheck.allowed && (
        <TouchableOpacity style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>+ Create an event</Text>
        </TouchableOpacity>
      )}
      <View style={{ gap: spacing.md, marginTop: spacing.md }}>
        {EVENTS.map((e) => (
          <View key={e.id}>
            <EventCard event={e} />
            <Text style={styles.audience}>
              {AUDIENCE_META[e.openTo].icon} {AUDIENCE_META[e.openTo].label} —{' '}
              {AUDIENCE_META[e.openTo].detail}
            </Text>
          </View>
        ))}
      </View>

      <Collapsible icon="🏘️" eyebrow="NEARBY" title={`Other ${CLAN_WORD.toLowerCase()}s`} accent={c.move}>
        {/* `clan`, not `c` — `c` is the palette in this file and shadowing it
            here silently resolved colours against the clan object. */}
        {ZONE_COMMUNITIES.map((clan, i) => (
          <View key={clan.id} style={styles.nearbyRow}>
            <Text style={styles.nearbyRank}>#{i + 1}</Text>
            <Text style={styles.nearbyEmoji}>{clan.emoji}</Text>
            <Text style={[styles.nearbyName, clan.isMine && { color: c.primary }]} numberOfLines={1}>
              {clan.name}
            </Text>
            <Text style={styles.nearbyHp}>{clan.avgHp}</Text>
          </View>
        ))}
      </Collapsible>
    </ScreenContainer>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  title: { ...typography.h2, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  headline: { marginTop: spacing.md },
  headlineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divider: { width: 1, height: 32, backgroundColor: colors.border },
  rank: { ...typography.h2, color: colors.text },
  rankCap: { ...typography.caption, color: colors.textFaint },
  rankSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  note: { ...typography.caption, color: colors.textFaint, marginTop: spacing.sm },

  qrBox: { backgroundColor: '#FFFFFF', padding: spacing.md, borderRadius: radii.md },
  qrPlaceholder: {
    width: 180,
    height: 180,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrPlaceholderIcon: { fontSize: 40, color: colors.textFaint },
  qrPlaceholderText: { ...typography.caption, color: colors.textDim, marginTop: spacing.sm },
  joinCode: {
    ...typography.h3,
    color: colors.primary,
    letterSpacing: 4,
    marginTop: spacing.md,
  },

  multRow: { flexDirection: 'row', alignItems: 'center' },
  multEmoji: { fontSize: 24 },
  multLabel: { ...typography.bodyBold, color: colors.text },
  multValue: { ...typography.h2, color: colors.sweat },

  memberRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md },
  memberMain: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  memberBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  memberReactions: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  memberName: { ...typography.bodyBold, color: colors.text },
  memberSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  memberAction: { ...typography.caption, color: colors.electric },
  memberRemove: { ...typography.caption, color: colors.danger },
  capNote: { ...typography.caption, color: colors.textFaint, marginTop: spacing.md },

  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  primaryBtnText: { ...typography.bodyBold, color: colors.bg },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  secondaryBtnText: { ...typography.bodyBold, color: colors.text },
  audience: { ...typography.tiny, color: colors.textFaint, marginTop: 4 },

  nearbyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.sm },
  nearbyRank: { ...typography.captionBold, color: colors.textFaint, width: 24 },
  nearbyEmoji: { fontSize: 16 },
  nearbyName: { ...typography.body, color: colors.text, flex: 1 },
  nearbyHp: { ...typography.captionBold, color: colors.text },
});
