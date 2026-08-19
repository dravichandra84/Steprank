
import { Linking, Platform, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Card, Pill, ProgressBar } from './ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { CHECKIN_GRACE_MIN, ClanEvent, EVENT_META } from '../data/mockData';
import { AUDIENCE_META, eventLinkFor } from '../data/community';

/**
 * Opens the venue in the device's native maps app.
 *
 * Deep-linking costs nothing and needs no dependency — an embedded map would
 * require react-native-maps, a development build, and a Google Maps Platform
 * billing account. For "where is this and how do I get there", the native app
 * is also simply better: it has live traffic, transit, and the user's saved
 * places.
 */

export function openDirections(lat: number, lng: number, label: string) {
  const encoded = encodeURIComponent(label);
  const nativeUrl = Platform.select({
    ios: `maps://?daddr=${lat},${lng}&q=${encoded}`,
    android: `geo:${lat},${lng}?q=${lat},${lng}(${encoded})`,
    default: '',
  });
  const webFallback = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  Linking.openURL(nativeUrl || webFallback).catch(() => Linking.openURL(webFallback));
}

/**
 * Hands the event to the OS share sheet.
 *
 * docs/SPEC.md chose share-out over an in-app feed deliberately — "the app
 * composes a card and hands it to the OS share sheet… works with a 200-person
 * group". This is that, for a single event.
 *
 * The message leads with the details rather than the link, because most of
 * these land in a WhatsApp group where the human-readable part is what people
 * actually read. Note what is NOT in it: no step counts, no HP, no member
 * names. An event invitation is about a time and a place.
 */
export async function shareEvent(event: ClanEvent) {
  const audience = AUDIENCE_META[event.openTo];
  const message = [
    `${EVENT_META[event.kind].icon} ${event.title}`,
    `${fmtWhen(event.startsAt)}`,
    `${event.venue}`,
    '',
    `${audience.icon} ${audience.detail}`,
    '',
    `Join us: ${eventLinkFor(event.id)}`,
  ].join('\n');

  await Share.share({ message });
}

function fmtWhen(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) +
    ' · ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  );
}

export function EventCard({ event }: { event: ClanEvent }) {
  const c = useTheme();
  const styles = useStyles();
  const meta = EVENT_META[event.kind];
  const start = new Date(event.startsAt);
  const now = new Date();
  const openFrom = new Date(start.getTime() - CHECKIN_GRACE_MIN * 60000);
  const openUntil = new Date(start.getTime() + (event.durationMin + CHECKIN_GRACE_MIN) * 60000);
  const checkInOpen = now >= openFrom && now <= openUntil;
  const isPast = now > openUntil;

  return (
    <Card>
      <View style={styles.top}>
        <Text style={styles.icon}>{meta.icon}</Text>
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={2}>
              {event.title}
            </Text>
            <Pill label={`+${event.bonusPct}%`} color={c.gold} />
          </View>
          <Text style={styles.circle}>{event.clanName}</Text>
        </View>
      </View>

      <View style={styles.metaBlock}>
        <Text style={styles.metaLine}>🕐 {fmtWhen(event.startsAt)}</Text>
        <TouchableOpacity
          onPress={() => openDirections(event.lat, event.lng, event.venue)}
          activeOpacity={0.7}
        >
          <Text style={styles.venueLink}>📍 {event.venue}</Text>
        </TouchableOpacity>
      </View>

      {event.checkedInCount > 0 && (
        <View style={{ marginTop: spacing.md }}>
          <ProgressBar
            progress={event.checkedInCount / Math.max(1, event.goingCount)}
            color={c.primary}
          />
          <Text style={styles.checkedInText}>
            {event.checkedInCount} of {event.goingCount} checked in on site
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.btn, styles.btnGhost]}
          onPress={() => openDirections(event.lat, event.lng, event.venue)}
          activeOpacity={0.8}
        >
          <Text style={styles.btnGhostText}>Directions</Text>
        </TouchableOpacity>

        {/* Share-out, per SPEC's "share sheet, not a feed" decision. */}
        <TouchableOpacity
          style={[styles.btn, styles.btnGhost]}
          onPress={() => shareEvent(event)}
          activeOpacity={0.85}
        >
          <Text style={styles.btnGhostText}>Share</Text>
        </TouchableOpacity>

        {event.iCheckedIn ? (
          <View style={[styles.btn, styles.btnDone]}>
            <Text style={styles.btnDoneText}>✓ Checked in</Text>
          </View>
        ) : checkInOpen ? (
          <TouchableOpacity style={[styles.btn, styles.btnPrimary]} activeOpacity={0.85}>
            <Text style={styles.btnPrimaryText}>Check in</Text>
          </TouchableOpacity>
        ) : isPast ? (
          <View style={[styles.btn, styles.btnMuted]}>
            <Text style={styles.btnMutedText}>Closed</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.btn, event.iAmGoing ? styles.btnDone : styles.btnPrimary]}
            activeOpacity={0.85}
          >
            <Text style={event.iAmGoing ? styles.btnDoneText : styles.btnPrimaryText}>
              {event.iAmGoing ? `✓ Going · ${event.goingCount}` : `Join · ${event.goingCount} going`}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.verifyNote}>
        {event.kind === 'meal'
          ? `Check in within ${event.checkInRadiusM}m to verify the meal — several people in the same place at the same time is the proof.`
          : `Check in within ${event.checkInRadiusM}m of the start to earn the group bonus.`}
      </Text>
    </Card>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { fontSize: 28 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  title: { ...typography.bodyBold, color: colors.text, flex: 1 },
  circle: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },

  metaBlock: { marginTop: spacing.md, gap: 4 },
  metaLine: { ...typography.caption, color: colors.textDim },
  venueLink: { ...typography.caption, color: colors.primary },

  checkedInText: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.sm },

  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  btnGhost: { borderWidth: 1, borderColor: colors.border },
  btnGhostText: { ...typography.captionBold, color: colors.textDim },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { ...typography.captionBold, color: colors.bg },
  btnDone: { borderWidth: 1, borderColor: colors.primary },
  btnDoneText: { ...typography.captionBold, color: colors.primary },
  btnMuted: { backgroundColor: colors.neutral },
  btnMutedText: { ...typography.captionBold, color: colors.textFaint },

  verifyNote: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
