import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Avatar, Card, ScreenContainer } from '../components/ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { ALL_CLANS, SEARCHABLE_PEOPLE, SearchablePerson, RankedCommunity } from '../data/mockData';
import { CLAN_WORD, COMMUNITY_MEMBER_CAP, matchesQuery } from '../data/community';
import { TIERS, ladderColor } from '../data/tiers';

/**
 * Find a clan to ask to join, or a person to connect with.
 *
 * ── THIS IS A SEARCH, NOT A DIRECTORY ─────────────────────────────────────
 * An empty query shows nothing. That is the design, not an unfinished state:
 * a screen that lists strangers and their health data the moment you open it
 * is a directory of people's bodies, and docs/PRODUCT-NOTES.md rules that out.
 * You have to know who or what you are looking for.
 *
 * Nothing here is ranked. The clan rows show Clan Points because that is
 * public on the clan board anyway; the people rows show only a nickname, an
 * area and a tier — the same three things a leaderboard row already shows,
 * and nothing more.
 *
 * ── THE TWO ASKS ARE DIFFERENT ────────────────────────────────────────────
 * Joining a clan is moderated: an owner or admin decides, and the request can
 * be refused. Connecting with a person is mutual and unranked, and the friends
 * layer never affects anyone's standing. Same screen, deliberately different
 * buttons, so the two never read as the same act.
 */


type Mode = 'clans' | 'people';

export default function ClanSearchScreen() {
  const c = useTheme();
  const styles = useStyles();
  const [mode, setMode] = useState<Mode>('clans');
  const [query, setQuery] = useState('');
  const [asked, setAsked] = useState<string[]>([]);

  const clanHits = useMemo(
    () =>
      query.trim()
        ? ALL_CLANS.filter((k) => matchesQuery([k.name, k.pincode, k.zone], query))
        : [],
    [query]
  );
  const peopleHits = useMemo(
    () =>
      query.trim()
        ? SEARCHABLE_PEOPLE.filter((p) => matchesQuery([p.name, p.areaName], query))
        : [],
    [query]
  );

  const hits = mode === 'clans' ? clanHits.length : peopleHits.length;
  const searching = query.trim().length > 0;

  return (
    <ScreenContainer>
      <Text style={styles.title}>Search</Text>

      <View style={styles.modeRow}>
        {(['clans', 'people'] as Mode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={[styles.modeChip, mode === m && { borderColor: c.primary, backgroundColor: c.primary + '14' }]}
            onPress={() => setMode(m)}
            activeOpacity={0.8}
          >
            <Text style={[styles.modeText, mode === m && { color: c.primary }]}>
              {m === 'clans' ? `${CLAN_WORD}s` : 'People'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={styles.input}
        value={query}
        onChangeText={setQuery}
        placeholder={mode === 'clans' ? 'Name, area or pincode' : 'Nickname'}
        placeholderTextColor={c.textFaint}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />

      {!searching && (
        <Text style={styles.hint}>
          {mode === 'clans'
            ? `Search by name, area or pincode. A ${CLAN_WORD.toLowerCase()} is bound to one pincode, so the ones you can actually join are the ones matching yours.`
            : 'Search by nickname. There is no list to browse — you have to know who you are looking for, which is the point.'}
        </Text>
      )}

      {searching && hits === 0 && (
        <Text style={styles.hint}>No {mode === 'clans' ? CLAN_WORD.toLowerCase() + 's' : 'people'} matching “{query.trim()}”.</Text>
      )}

      {mode === 'clans' &&
        clanHits.map((k) => (
          <ClanResult
            key={k.id}
            clan={k}
            asked={asked.includes(k.id)}
            onAsk={() => setAsked([...asked, k.id])}
          />
        ))}

      {mode === 'people' &&
        peopleHits.map((p) => (
          <PersonResult
            key={p.id}
            person={p}
            asked={asked.includes(p.id)}
            onAsk={() => setAsked([...asked, p.id])}
          />
        ))}
    </ScreenContainer>
  );
}

function ClanResult({
  clan,
  asked,
  onAsk,
}: {
  clan: RankedCommunity;
  asked: boolean;
  onAsk: () => void;
}) {
  const c = useTheme();
  const styles = useStyles();
  const full = clan.memberCount >= COMMUNITY_MEMBER_CAP;

  return (
    <Card>
      <View style={styles.row}>
        <Text style={styles.emoji}>{clan.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {clan.name}
            {clan.isMine ? ' · yours' : ''}
          </Text>
          <Text style={styles.sub}>
            {clan.memberCount}/{COMMUNITY_MEMBER_CAP} members · {clan.pincode} ·{' '}
            {clan.clanPoints.toLocaleString()} pts
          </Text>
        </View>
      </View>

      {clan.isMine ? null : full ? (
        <Text style={styles.blocked}>
          Full at {COMMUNITY_MEMBER_CAP}. Someone has to leave before anyone else can join.
        </Text>
      ) : (
        <TouchableOpacity
          style={[styles.askBtn, asked && styles.askBtnDone]}
          onPress={onAsk}
          disabled={asked}
          activeOpacity={0.85}
        >
          <Text style={[styles.askBtnText, asked && { color: c.textDim }]}>
            {asked ? 'Request sent — an admin will decide' : 'Ask to join'}
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

function PersonResult({
  person,
  asked,
  onAsk,
}: {
  person: SearchablePerson;
  asked: boolean;
  onAsk: () => void;
}) {
  const c = useTheme();
  const styles = useStyles();
  const tier = TIERS.find((t) => t.key === person.tier)!;
  const already = person.link === 'linked';
  const pending = person.link === 'requested' || asked;

  return (
    <Card>
      <View style={styles.row}>
        <Avatar emoji={person.avatar} size={40} />
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text style={styles.name}>{person.name}</Text>
          <Text style={styles.sub}>
            {person.areaName} ·{' '}
            <Text style={{ color: ladderColor(tier.key, c) }}>
              {tier.icon} {tier.name}
            </Text>
          </Text>
        </View>
      </View>

      {already ? (
        <Text style={styles.blocked}>Already connected. Friends and family are never ranked.</Text>
      ) : (
        <TouchableOpacity
          style={[styles.askBtn, pending && styles.askBtnDone]}
          onPress={onAsk}
          disabled={pending}
          activeOpacity={0.85}
        >
          <Text style={[styles.askBtnText, pending && { color: c.textDim }]}>
            {pending ? 'Request sent' : 'Send a request'}
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    title: { ...typography.h1, color: colors.text },
    modeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
    modeChip: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    modeText: { ...typography.captionBold, color: colors.textDim },
    input: {
      ...typography.body,
      color: colors.text,
      backgroundColor: colors.surface,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      marginTop: spacing.md,
    },
    hint: { ...typography.caption, color: colors.textFaint, marginTop: spacing.lg, lineHeight: 19 },
    row: { flexDirection: 'row', alignItems: 'center' },
    emoji: { fontSize: 26, width: 40, textAlign: 'center' },
    name: { ...typography.bodyBold, color: colors.text },
    sub: { ...typography.tiny, color: colors.textFaint, marginTop: 2 },
    askBtn: {
      marginTop: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: colors.primary,
      alignItems: 'center',
    },
    askBtnDone: { borderColor: colors.border, backgroundColor: colors.surfaceHigh },
    askBtnText: { ...typography.captionBold, color: colors.primary },
    blocked: { ...typography.tiny, color: colors.textFaint, marginTop: spacing.md, lineHeight: 15 },
  });

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
