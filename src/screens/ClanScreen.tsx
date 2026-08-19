import { useState, useMemo } from 'react';
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Avatar, Card, ScreenContainer, SectionTitle } from '../components/ui';
import { EventCard } from '../components/EventCard';
import { LevelBackdrop } from '../components/LevelHeader';
import { ReactionRow } from '../components/ReactionRow';
import { Podium } from '../components/Podium';
import { ClanBoard } from '../components/ClanBoard';
import { Fill, fillDelay } from '../components/Fill';
import { ReactionTally, addReaction, totalReactions } from '../data/reactions';
import { radii, spacing, typography } from '../theme/theme';
import { Palette, pillarInk } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import {
  ALL_CLANS,
  EVENTS,
  MONTH_LENGTHS,
  MY_CLAN,
  MY_CLAN_GLOBAL_RANK,
  MY_CLAN_MEMBERS,
  MY_CLAN_RANK,
  MY_COMMUNITY,
  JOIN_REQUESTS,
  ZONE_COMMUNITIES,
} from '../data/mockData';
import { HEALTH, POINTS, POINT_ORDER } from '../data/points';
import { Kinship } from '../data/friends';
import { FRIEND_LINKS } from '../data/mockData';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ClanStackParamList } from '../navigation/types';
import {
  AUDIENCE_META,
  COMMUNITY_MEMBER_CAP,
  CLAN_WORD,
  ROLE_META,
  canAcceptRequest,
  canCreateEvent,
  canModerateRequests,
  canPromote,
  canRemoveMember,
  clanHighlights,
  communityScore,
  isMvp,
  MVP_PLACES,
  rankedMembers,
  joinWebLinkFor,
} from '../data/community';



type Props = NativeStackScreenProps<ClanStackParamList, 'ClanHome'>;

export default function ClanScreen({ navigation }: Props) {
  const c = useTheme();
  const styles = useStyles();
  const [showQr, setShowQr] = useState(false);

  // Local and non-persisted, same as everything else interactive in Phase 1.
  const [openMember, setOpenMember] = useState<string | null>(null);
  const [reactions, setReactions] = useState<Record<string, ReactionTally>>({});
  const [highlightReactions, setHighlightReactions] = useState<Record<string, ReactionTally>>({});

  // Kinship starts from the roster's own labels and is editable per member.
  const [kin, setKin] = useState<Record<string, Kinship | undefined>>(() =>
    Object.fromEntries(MY_CLAN_MEMBERS.map((m) => [m.id, m.kinship]))
  );

  /**
   * Which highlights the user has already engaged with.
   *
   * This is the "notify me about these updates" part, done the only way Phase 1
   * allows: an in-app count, not a push. Push notifications are explicitly out
   * of scope in docs/SPEC.md, and a coach that refuses to nag would sit badly
   * beside a clan feed that pings. The badge clears as each one is reacted to.
   */
  const [seenHighlights, setSeenHighlights] = useState<string[]>([]);

  const highlights = clanHighlights(
    MY_CLAN_MEMBERS,
    MONTH_LENGTHS[MONTH_LENGTHS.length - 1],
    MONTH_LENGTHS[MONTH_LENGTHS.length - 2]
  );
  const unseenHighlights = highlights.filter((h) => !seenHighlights.includes(h.member.id)).length;

  /** Biggest contributor, so member bars are a share of the top rather than of
   *  an arbitrary ceiling. */
  const topHp = Math.max(...MY_CLAN_MEMBERS.map((m) => m.monthHp), 1);
  const ranked = rankedMembers(MY_CLAN_MEMBERS);
  const mvpIds = new Set(ranked.filter((m) => isMvp(m.rank)).map((m) => m.id));
  const linkedFriends = FRIEND_LINKS.filter((l) => l.state === 'linked').length;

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

  /**
   * The nearest rival on the city board, and the distance to them.
   *
   * Derived here rather than typed: it falls straight out of the board's own
   * ordering. Prefer the clan ABOVE — a gap you can close is more use than a
   * lead you are defending — and fall back to the one below when the clan is
   * already top.
   */
  const gap = useMemo(() => {
    const i = ALL_CLANS.findIndex((x) => x.isMine);
    if (i < 0) return null;
    const above = ALL_CLANS[i - 1];
    if (above) {
      return { clan: above, points: above.clanPoints - ALL_CLANS[i].clanPoints, behind: true };
    }
    const below = ALL_CLANS[i + 1];
    if (below) {
      return { clan: below, points: ALL_CLANS[i].clanPoints - below.clanPoints, behind: false };
    }
    return null;
  }, []);

  const [decided, setDecided] = useState<Record<string, 'accepted' | 'declined'>>({});
  const pendingRequests = JOIN_REQUESTS.filter((r) => !decided[r.id]);
  const decide = (id: string, verdict: 'accepted' | 'declined') =>
    setDecided((d) => ({ ...d, [id]: verdict }));

  const eventCheck = canCreateEvent(myRole);

  return (
    <ScreenContainer backdrop={<LevelBackdrop />}>
      <Text style={styles.title}>{MY_CLAN.name}</Text>
      <Text style={styles.subtitle}>
        {MY_CLAN.emoji} {MY_CLAN.areaName} · {MY_CLAN.pincode}
      </Text>

      {/* ── STANDING ─────────────────────────────────────────────────────
          The headline is CLAN POINTS, because that is the number the board
          actually ranks on. It used to be absent from this card entirely: the
          card led with a rank and an average, and the reader had no way to see
          the quantity either was derived from.

          Both ranks are shown. A clan sits on one city-wide board (there is no
          age or area split) but the neighbourhood comparison is the one people
          feel, so saying only one of them leaves the other as a surprise
          further down the screen.

          The gap line is the useful part: a rank tells you where you are, a
          gap tells you whether it is worth chasing. */}
      <Card style={styles.headline}>
        <Text style={styles.standingLabel}>{HEALTH.icon} {CLAN_WORD.toUpperCase()} POINTS THIS MONTH</Text>
        <Text style={styles.standingValue}>{MY_COMMUNITY.clanPoints.toLocaleString()}</Text>

        <View style={styles.rankPips}>
          <View style={[styles.rankPip, { borderColor: c.primary + '55', backgroundColor: c.primary + '14' }]}>
            <Text style={[styles.rankPipNum, { color: c.primary }]}>#{MY_CLAN_RANK}</Text>
            <Text style={styles.rankPipLabel}>of {ZONE_COMMUNITIES.length} nearby</Text>
          </View>
          <View style={[styles.rankPip, { borderColor: c.electric + '55', backgroundColor: c.electric + '14' }]}>
            <Text style={[styles.rankPipNum, { color: c.electric }]}>#{MY_CLAN_GLOBAL_RANK}</Text>
            <Text style={styles.rankPipLabel}>of {ALL_CLANS.length} in the city</Text>
          </View>
        </View>

        {gap && (
          <Text style={styles.gapLine}>
            {gap.behind ? (
              <>
                <Text style={styles.gapNum}>{gap.points.toLocaleString()}</Text> behind{' '}
                {gap.clan.emoji} {gap.clan.name}
              </>
            ) : (
              <>
                <Text style={styles.gapNum}>{gap.points.toLocaleString()}</Text> clear of{' '}
                {gap.clan.emoji} {gap.clan.name}
              </>
            )}
          </Text>
        )}

        <View style={styles.headlineRow}>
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
          <View style={styles.divider} />
          <View>
            <Text style={styles.rank}>{MY_CLAN.communityStreak}</Text>
            <Text style={styles.rankSub}>day {CLAN_WORD.toLowerCase()} streak</Text>
          </View>
        </View>

        <Text style={styles.note}>
          {MY_CLAN.hitGoalToday} of {MY_CLAN.memberCount} hit their goal today. Every member's
          share is their own Health Points — nothing is redistributed.
        </Text>
      </Card>

      {/* ── REQUESTS ─────────────────────────────────────────────────────
          Only the owner and admins see this at all — `canModerateRequests` is
          the same permission that governs removing a member, so the people who
          can show someone out are exactly the people who can let them in.

          A request that cannot be accepted still appears, with the reason.
          Hiding it would leave the requester waiting on a decision nobody was
          ever shown. */}
      {canModerateRequests(myRole) && pendingRequests.length > 0 && (
        <>
          <View style={styles.sectionHead}>
            <SectionTitle>Requests to join</SectionTitle>
            <View style={[styles.badgeDot, { backgroundColor: c.accent }]}>
              <Text style={styles.badgeDotText}>{pendingRequests.length}</Text>
            </View>
          </View>
          <Card style={{ padding: 0 }}>
            {pendingRequests.map((r, i) => {
              const check = canAcceptRequest(myRole, r, MY_CLAN.pincode, MY_CLAN.memberCount);
              return (
                <View key={r.id} style={[styles.reqRow, i > 0 && styles.reqRowDivided]}>
                  <Avatar emoji={r.avatar} size={38} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={styles.reqName}>{r.name}</Text>
                    <Text style={styles.reqSub}>
                      {r.pincode} · {r.monthHp.toLocaleString()} HP this month
                    </Text>
                    {r.note ? <Text style={styles.reqNote}>“{r.note}”</Text> : null}
                    {!check.allowed && <Text style={styles.reqBlocked}>{check.reason}</Text>}
                  </View>
                  <View style={styles.reqActions}>
                    {check.allowed && (
                      <TouchableOpacity
                        style={[styles.reqBtn, { borderColor: c.primary }]}
                        onPress={() => decide(r.id, 'accepted')}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.reqBtnText, { color: c.primary }]}>Accept</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.reqBtn, { borderColor: c.border }]}
                      onPress={() => decide(r.id, 'declined')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.reqBtnText, { color: c.textDim }]}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </Card>
          <Text style={styles.capNote}>
            {MY_CLAN.memberCount} of {COMMUNITY_MEMBER_CAP} seats taken. Declining is silent —
            the app never tells someone who turned them down.
          </Text>
        </>
      )}

      {/* ── MOVING UP ────────────────────────────────────────────────────
          Who is improving, measured per day against their OWN last month —
          not against each other. That distinction is the design: a clan board
          already ranks people, and a second one framed as "who's best" adds
          nothing. "Up 20% on yourself" is a thing every member can be true of
          at once.

          Only gains appear. A member going backwards is never surfaced —
          PRODUCT-NOTES forbids per-member visibility of who missed, because a
          group that can see who slipped becomes a group that blames them. */}
      {highlights.length > 0 && (
        <>
          <View style={styles.sectionHead}>
            <SectionTitle>Moving up</SectionTitle>
            {unseenHighlights > 0 && (
              <View style={[styles.badgeDot, { backgroundColor: c.primary }]}>
                <Text style={styles.badgeDotText}>{unseenHighlights}</Text>
              </View>
            )}
          </View>
          <Card style={{ padding: 0 }}>
            {highlights.map((h, i) => {
              const tally = highlightReactions[h.member.id] ?? {};
              return (
                <View
                  key={h.member.id}
                  style={[i !== highlights.length - 1 && styles.memberBorder, styles.highlightRow]}
                >
                  <View style={styles.memberRow2}>
                    <Avatar emoji={h.member.avatar} size={34} />
                    <View style={{ flex: 1, marginLeft: spacing.sm }}>
                      <Text style={styles.memberName}>{h.member.name}</Text>
                      <Text style={[styles.highlightNote, { color: c.primary }]}>{h.note}</Text>
                    </View>
                  </View>
                  {/* React to the update itself, not to the person's totals. */}
                  <View style={{ marginTop: spacing.sm }}>
                    <ReactionRow
                      tally={tally}
                      sentToday={totalReactions(tally)}
                      onReact={(k) => {
                        setHighlightReactions((prev) => ({
                          ...prev,
                          [h.member.id]: addReaction(prev[h.member.id] ?? {}, k),
                        }));
                        setSeenHighlights((prev) =>
                          prev.includes(h.member.id) ? prev : [...prev, h.member.id]
                        );
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </Card>
          <Text style={styles.capNote}>
            Measured per day against each person's own previous month, so a partial month doesn't
            read as a drop. Only improvements are shown.
          </Text>
        </>
      )}

      {/* ── MVPs ─────────────────────────────────────────────────────────
          A podium inside your own clan.

          Every clan has three, which is the whole reason it exists: there is
          one #1 in the city, but there are three MVPs in each clan, so this is
          a top-three finish that is actually reachable for someone who will
          never appear on a zone board.

          It pays nothing — see MVP_PLACES in community.ts. Recognition, not
          currency. */}
      <SectionTitle>{`${CLAN_WORD} MVPs`}</SectionTitle>
      <Podium
        accent={c.gold}
        entries={ranked.slice(0, MVP_PLACES).map((m) => ({
          id: m.id,
          emoji: m.avatar,
          name: m.id === 'self' ? 'You' : m.name,
          value: `${m.monthHp.toLocaleString()} HP`,
          suffix: `${m.sharePct}% of us`,
          isSelf: m.id === 'self',
        }))}
      />
      <Text style={styles.capNote}>
        Top three contributors this month, in this {CLAN_WORD.toLowerCase()}. Every{' '}
        {CLAN_WORD.toLowerCase()} has three, and they reset with the month. The badge is
        recognition — it earns no Health Points and no prize eligibility.
      </Text>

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
                    <View style={styles.memberNameRow}>
                      <Text style={styles.memberName}>
                        {m.name}
                        {ROLE_META[m.role].icon ? ` ${ROLE_META[m.role].icon}` : ''}
                      </Text>
                      {mvpIds.has(m.id) && (
                        <View style={[styles.kinTag, { borderColor: c.gold + '88' }]}>
                          <Text style={[styles.kinTagText, styles.mvpTagText, { color: c.gold }]}>
                            MVP
                          </Text>
                        </View>
                      )}
                      {kin[m.id] && (
                        <View style={[styles.kinTag, { borderColor: c.accent + '77' }]}>
                          <Text style={[styles.kinTagText, { color: c.accent }]}>
                            {kin[m.id]}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.memberSub}>
                      {m.monthHp} HP · {m.activeDays} active days
                      {totalReactions(tally) > 0 ? ` · ${totalReactions(tally)} reactions` : ''}
                    </Text>

                    {/* ── THE SPLIT, ON THE ROW ────────────────────────────
                        This was hidden behind a tap, which meant the roster
                        showed a total and nothing about where it came from.
                        "Who contributes what" is the question a clan roster
                        exists to answer, and a 2,600 built on movement is a
                        different member from a 2,600 built on sleep and meals.

                        One stacked bar rather than three: it shows the mix AND
                        the size against the clan's best contributor in a single
                        row, which three separate bars could not do without
                        taking three times the height. */}
                    <View style={styles.memberTrack}>
                      {POINT_ORDER.map((k) => (
                        <Fill
                          key={k}
                          progress={m[k] / topHp}
                          color={c[k]}
                          style={styles.memberSeg}
                          delay={fillDelay(i)}
                        />
                      ))}
                    </View>
                    <Text style={styles.memberSplit}>
                      {POINT_ORDER.map((k) => `${POINTS[k].icon} ${m[k]}`).join('   ')}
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
                  {/* The same Heart / Mind / Soul split the leaderboard shows
                      for the user, for a clan mate. Contribution you can read
                      rather than just a total. */}
                  <View style={styles.pillarRow}>
                    {POINT_ORDER.map((k) => {
                      const value = m[k];
                      return (
                        <View key={k} style={styles.pillarCol}>
                          <Text style={styles.pillarIcon}>{POINTS[k].icon}</Text>
                          <Text style={[styles.pillarValue, { color: pillarInk(k, c) }]}>
                            {value}
                          </Text>
                          <Text style={styles.pillarLabel}>{POINTS[k].short}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Family / friend is a private label. It changes nothing
                      about ranking, scoring or what anyone can see — see
                      CommunityMember.kinship. */}
                  <Text style={styles.kinPrompt}>How do you know them?</Text>
                  <View style={styles.kinRow}>
                    {(['family', 'friend'] as const).map((k) => {
                      const on = kin[m.id] === k;
                      return (
                        <TouchableOpacity
                          key={k}
                          style={[
                            styles.kinChip,
                            on && { borderColor: c.accent, backgroundColor: c.accent + '1F' },
                          ]}
                          onPress={() =>
                            setKin((prev) => ({ ...prev, [m.id]: prev[m.id] === k ? undefined : k }))
                          }
                          activeOpacity={0.75}
                        >
                          <Text style={[styles.kinChipText, on && { color: c.accent }]}>
                            {k === 'family' ? '👨‍👩‍👧 Family' : '🤝 Friend'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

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

      {/* ── STANDINGS ────────────────────────────────────────────────────
          Moved here from the Leaderboard tab, which is about individuals.
          A clan's standing belongs next to the clan.

          This replaced a thin "other clans nearby" fold that ranked on avgHp
          while the real board ranks on Clan Points — two boards on one app
          disagreeing about who is winning. There is one board now. */}
      <SectionTitle>{`${CLAN_WORD} standings`}</SectionTitle>
      <ClanBoard />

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

      {/* ── INVITE, then SEARCH, then FRIENDS ────────────────────────────
          The three ways a clan grows, in order of how direct they are: hand
          someone your code, go looking for a clan or a person, or open the
          people you already have.

          Invite stays below the standing, the members and the events — the
          people who open this tab daily are already members, and recruiting is
          the occasional job. But it sits above search because sharing a code
          with a neighbour is the common case; searching is what you do when
          you don't have one to hand. */}
      <SectionTitle>Invite</SectionTitle>
      <Card style={{ alignItems: 'center' }}>
        {showQr ? (
          <View style={styles.qrBox}>
            {/* Hardcoded black-on-white, deliberately: a QR code is read by a
                camera, not a person, and scanners want maximum contrast. It must
                NOT follow the palette. (It used to use #0A0A12, a retired hex —
                right idea, wrong constant.) */}
            <QRCode value={joinLink} size={180} backgroundColor="#FFFFFF" color="#000000" />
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


      {/* Search sits directly above the friends link because the two answer
          the same question — "how do I add someone?" — from opposite ends:
          one finds strangers to ask, the other is who you already have. */}
      <TouchableOpacity
        style={styles.friendsLink}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('ClanSearch')}
      >
        <Text style={styles.friendsIcon}>🔎</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.friendsLabel}>Find {CLAN_WORD.toLowerCase()}s and friends</Text>
          <Text style={styles.friendsSub}>Ask to join · send a request</Text>
        </View>
        <Text style={styles.friendsChevron}>›</Text>
      </TouchableOpacity>

      {/* Friends & family moved here from Profile.

          Two different groups, deliberately kept apart on one screen: the clan
          is your pincode and it is ranked; friends and family are anywhere in
          the world and are never ranked. Sitting in the same tab is convenient,
          not a merge — the friends layer still has no score, no roster and no
          prize eligibility, and nothing about its data changed by moving. */}
      <TouchableOpacity
        style={styles.friendsLink}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Friends')}
      >
        <Text style={styles.friendsIcon}>👨‍👩‍👧</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.friendsLabel}>Friends & family</Text>
          <Text style={styles.friendsSub}>{linkedFriends} connected · never ranked</Text>
        </View>
        <Text style={styles.friendsChevron}>›</Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  title: { ...typography.h2, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  headline: { marginTop: spacing.md },
  reqRow: { flexDirection: 'row', alignItems: 'flex-start', padding: spacing.md },
  reqRowDivided: { borderTopWidth: 1, borderTopColor: colors.border },
  reqName: { ...typography.bodyBold, color: colors.text },
  reqSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  reqNote: { ...typography.tiny, color: colors.textDim, marginTop: spacing.xs, fontStyle: 'italic' },
  reqBlocked: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.xs, lineHeight: 15 },
  reqActions: { gap: spacing.xs, marginLeft: spacing.sm },
  reqBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  reqBtnText: { ...typography.tiny, fontWeight: '800' },
  standingLabel: { ...typography.label, color: colors.textFaint },
  standingValue: { ...typography.display, color: colors.text, marginTop: 2 },
  rankPips: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  rankPip: { flex: 1, borderWidth: 1, borderRadius: radii.md, paddingVertical: spacing.sm, alignItems: 'center' },
  rankPipNum: { ...typography.h2 },
  rankPipLabel: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  gapLine: { ...typography.caption, color: colors.textDim, marginTop: spacing.md },
  gapNum: { ...typography.captionBold, color: colors.text },
  headlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // The gap line sits directly above; without this the rival's name reads as
    // a caption on "613 avg HP per member".
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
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
  memberRow2: { flexDirection: 'row', alignItems: 'center' },
  friendsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  friendsIcon: { fontSize: 22, marginRight: spacing.md },
  friendsLabel: { ...typography.bodyBold, color: colors.text },
  friendsSub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
  friendsChevron: { ...typography.h3, color: colors.textFaint },
  memberNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  memberTrack: {
    flexDirection: 'row',
    height: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.neutral,
    overflow: 'hidden',
    marginTop: 6,
  },
  memberSeg: { height: '100%' },
  memberSplit: { ...typography.tiny, color: colors.textFaint, marginTop: 3 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badgeDot: {
    minWidth: 20,
    height: 20,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeDotText: { ...typography.tiny, color: '#08110C' },
  highlightRow: { padding: spacing.md },
  highlightNote: { ...typography.caption, marginTop: 2 },
  pillarRow: { flexDirection: 'row', marginBottom: spacing.md },
  pillarCol: { flex: 1, alignItems: 'center' },
  pillarIcon: { fontSize: 16 },
  pillarValue: { ...typography.bodyBold, marginTop: 2 },
  pillarLabel: { ...typography.tiny, color: colors.textFaint, letterSpacing: 0.5 },
  kinPrompt: { ...typography.tiny, color: colors.textFaint, marginBottom: spacing.sm },
  kinRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  kinChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kinChipText: { ...typography.tiny, color: colors.textDim },
  kinTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  kinTagText: { ...typography.tiny, textTransform: 'capitalize' },
  // MVP is an initialism — `capitalize` on the kinship tag turns it into "Mvp".
  mvpTagText: { textTransform: 'none' },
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

});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
