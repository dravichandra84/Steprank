
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Card, Pill, ProgressBar, ScreenContainer } from '../components/ui';
import { openDirections, shareEvent } from '../components/EventCard';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { EVENTS, EVENT_META, MY_CLAN } from '../data/mockData';
import { AUDIENCE_META, canCheckIn } from '../data/community';
import { ClanStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<ClanStackParamList, 'EventDetail'>;

/**
 * One clan event, in full — and the landing point for a shared link.
 *
 * ── WHY THIS SCREEN EXISTS ────────────────────────────────────────────────
 * `steprank://event/<id>` needs somewhere to land. Before this, a shared link
 * had nothing to open: the Clan tab was a bare screen with no route of its own.
 *
 * ── THE AUTHORISATION QUESTION ────────────────────────────────────────────
 * Following a link is not the same as being allowed to score from the event.
 * `canCheckIn()` decides that, and this screen is the first thing in the app
 * ever to call it — it has been written, exported and unused since events were
 * added. Someone from another clan can open a 'nearby' event and turn up; a
 * 'community' event tells them plainly that it's for the host clan, rather than
 * showing a check-in button that would fail.
 *
 * Note what stays separate even for a joint event, per community.ts: everyone
 * earns their own Health Points into their own clan's total. A shared event
 * means more people in the park, never merged standings.
 */

function fmtWhen(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) +
    ' · ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  );
}

export default function EventDetailScreen({ route }: Props) {
  const c = useTheme();
  const styles = useStyles();
  const event = EVENTS.find((e) => e.id === route.params.eventId);

  // A link can outlive the event it points at, or simply be wrong. Say so
  // plainly rather than rendering an empty screen.
  if (!event) {
    return (
      <ScreenContainer>
        <Text style={styles.title}>Event not found</Text>
        <Text style={styles.body}>
          This link points at an event that isn't around any more. Ask whoever shared it for a
          fresh one.
        </Text>
      </ScreenContainer>
    );
  }

  const meta = EVENT_META[event.kind];
  const audience = AUDIENCE_META[event.openTo];

  // The visitor is the signed-in user's clan. In Phase 1 that is always
  // MY_CLAN; when accounts exist this comes from the profile.
  const gate = canCheckIn(
    { hostCommunityId: event.clanId, hostZone: MY_CLAN.zone, openTo: event.openTo },
    { communityId: MY_CLAN.id, zone: MY_CLAN.zone }
  );

  return (
    <ScreenContainer>
      <Text style={styles.icon}>{meta.icon}</Text>
      <Text style={styles.title}>{event.title}</Text>
      <Text style={styles.host}>{event.clanName}</Text>

      <Card style={{ marginTop: spacing.lg }}>
        <Text style={styles.label}>WHEN</Text>
        <Text style={styles.value}>{fmtWhen(event.startsAt)}</Text>

        <Text style={[styles.label, { marginTop: spacing.md }]}>WHERE</Text>
        <TouchableOpacity onPress={() => openDirections(event.lat, event.lng, event.venue)}>
          <Text style={[styles.value, { color: c.primary }]}>{event.venue}</Text>
        </TouchableOpacity>

        <Text style={[styles.label, { marginTop: spacing.md }]}>WHO CAN JOIN</Text>
        <Text style={styles.value}>
          {audience.icon} {audience.label}
        </Text>
        <Text style={styles.sub}>{audience.detail}</Text>
      </Card>

      <Card style={{ marginTop: spacing.md }}>
        <View style={styles.row}>
          <Text style={styles.label}>GOING</Text>
          <Pill label={`+${event.bonusPct}%`} color={c.health} />
        </View>
        <Text style={styles.value}>{event.goingCount} people</Text>
        {event.checkedInCount > 0 && (
          <>
            <ProgressBar progress={event.checkedInCount / event.goingCount} color={c.primary} />
            <Text style={styles.sub}>
              {event.checkedInCount} checked in within {event.checkInRadiusM}m
            </Text>
          </>
        )}
      </Card>

      {/* The gate. When it's closed the reason is shown instead of a button
          that would fail — same idiom as canCheer and canRemoveMember. */}
      {gate.allowed ? (
        <TouchableOpacity style={[styles.btn, { backgroundColor: c.primary }]} activeOpacity={0.85}>
          <Text style={styles.btnText}>
            {event.iAmGoing ? `✓ Going · ${event.goingCount}` : 'Join this event'}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.btn, { backgroundColor: c.surfaceHigh }]}>
          <Text style={[styles.btnText, { color: c.textDim }]}>{gate.reason}</Text>
        </View>
      )}

      <TouchableOpacity style={styles.shareBtn} onPress={() => shareEvent(event)} activeOpacity={0.8}>
        <Text style={styles.shareText}>Share this event</Text>
      </TouchableOpacity>

      <Text style={styles.footnote}>
        {event.kind === 'meal'
          ? `Check in within ${event.checkInRadiusM}m to verify the meal — several people in the same place at the same time is the proof.`
          : `Check in within ${event.checkInRadiusM}m of the start to earn the group bonus.`}{' '}
        Everyone earns their own Health Points, into their own clan's total.
      </Text>
    </ScreenContainer>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    icon: { fontSize: 40 },
    title: { ...typography.h1, color: colors.text, marginTop: spacing.sm },
    host: { ...typography.caption, color: colors.textDim, marginTop: 2 },
    label: { ...typography.tiny, color: colors.textFaint, letterSpacing: 1.2, fontWeight: '800' },
    value: { ...typography.bodyBold, color: colors.text, marginTop: 2 },
    sub: { ...typography.caption, color: colors.textDim, marginTop: 4 },
    body: { ...typography.body, color: colors.textDim, marginTop: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    btn: {
      marginTop: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: radii.md,
      alignItems: 'center',
    },
    btnText: { ...typography.bodyBold, color: '#08110C' },
    shareBtn: { marginTop: spacing.md, paddingVertical: spacing.sm, alignItems: 'center' },
    shareText: { ...typography.captionBold, color: colors.textDim },
    footnote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.lg },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
