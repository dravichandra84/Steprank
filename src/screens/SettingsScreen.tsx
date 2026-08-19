import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Card, ScreenContainer, SectionTitle } from '../components/ui';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme, useThemeControl } from '../theme/ThemeContext';
import { PALETTE_LABELS } from '../theme/palettes';
import { useApp } from '../context/AppContext';
import * as GoogleDrive from '../lib/googleDrive';
import { AREA_OPTIONS } from '../data/areas';
import { PERFECT_DAY, POINTS_RULES } from '../data/scoring';
import {
  PLANS,
  PLUS_ENTITLEMENTS,
  monetisationActive,
  planStatusLine,
} from '../data/subscription';




export default function SettingsScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { override, setOverride } = useThemeControl();
  const { profile, updateProfile, restoreProfile } = useApp();
  const [goalInput, setGoalInput] = useState(String(profile?.dailyGoal ?? 8000));
  // Phase 1: local UI state only. Phase 2 persists these and drives real
  // HealthKit / Health Connect and location permission requests.
  const [allDay, setAllDay] = useState(true);
  const [allDayGps, setAllDayGps] = useState(false);

  const commitGoal = () => {
    const parsed = parseInt(goalInput.replace(/[^0-9]/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      updateProfile({ dailyGoal: parsed });
    } else {
      setGoalInput(String(profile?.dailyGoal ?? 8000));
    }
  };

  // --- Google Drive backup/sync ---
  const driveAvailable = Platform.OS === 'ios' || Platform.OS === 'android';
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [driveBusy, setDriveBusy] = useState<'connect' | 'backup' | 'restore' | 'disconnect' | null>(null);

  useEffect(() => {
    if (!driveAvailable) return;
    (async () => {
      setDriveConnected(await GoogleDrive.isConnected());
      setLastBackupAt(await GoogleDrive.getLastBackupAt());
    })();
  }, [driveAvailable]);

  const handleDriveError = (e: unknown) => {
    const message = e instanceof Error ? e.message : 'Something went wrong.';
    Alert.alert('Google Drive', message);
  };

  const handleConnect = async () => {
    setDriveBusy('connect');
    try {
      await GoogleDrive.connect();
      setDriveConnected(true);
      if (profile) {
        const { backedUpAt } = await GoogleDrive.backupProfile(profile);
        setLastBackupAt(backedUpAt);
      }
    } catch (e) {
      handleDriveError(e);
    } finally {
      setDriveBusy(null);
    }
  };

  const handleBackupNow = async () => {
    if (!profile) return;
    setDriveBusy('backup');
    try {
      const { backedUpAt } = await GoogleDrive.backupProfile(profile);
      setLastBackupAt(backedUpAt);
    } catch (e) {
      handleDriveError(e);
    } finally {
      setDriveBusy(null);
    }
  };

  const handleRestore = () => {
    Alert.alert(
      'Restore from Google Drive?',
      'This replaces your profile on this device with the version saved in Drive.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: async () => {
            setDriveBusy('restore');
            try {
              const result = await GoogleDrive.restoreProfile();
              if (!result) {
                Alert.alert('Google Drive', "No backup found yet — tap 'Back up now' first.");
                return;
              }
              await restoreProfile(result.profile);
              setLastBackupAt(result.backedUpAt);
              Alert.alert('Google Drive', 'Profile restored from Drive.');
            } catch (e) {
              handleDriveError(e);
            } finally {
              setDriveBusy(null);
            }
          },
        },
      ]
    );
  };

  const handleDisconnect = () => {
    Alert.alert('Disconnect Google Drive?', 'You can reconnect any time — your backup file stays in Drive.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          setDriveBusy('disconnect');
          try {
            await GoogleDrive.disconnect();
            setDriveConnected(false);
            setLastBackupAt(null);
          } catch (e) {
            handleDriveError(e);
          } finally {
            setDriveBusy(null);
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer>
      <Text style={styles.title}>Settings</Text>

      {/* Appearance. Auto is the default — asking someone to pick a theme
          before they have seen the app is a choice with no information behind
          it. The manual pins are for people who want one look regardless. */}
      <SectionTitle>Appearance</SectionTitle>
      <Card>
        <Text style={styles.label}>Theme</Text>
        <Text style={styles.helpText}>
          Auto follows the clock — bright in daylight, warm at golden hour, dark at night, so
          the app is readable outdoors and easy on the eyes before bed.
        </Text>
        <View style={styles.themeRow}>
          {([null, 'day', 'dusk', 'night'] as const).map((opt) => {
            const on = override === opt;
            return (
              <TouchableOpacity
                key={opt ?? 'auto'}
                style={[
                  styles.themeChip,
                  on && { borderColor: c.primary, backgroundColor: c.primary + '22' },
                ]}
                onPress={() => setOverride(opt)}
                activeOpacity={0.8}
              >
                <Text style={[styles.themeChipText, on && { color: c.primary }]}>
                  {opt === null ? '🕒 Auto' : PALETTE_LABELS[opt]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      <SectionTitle>Daily goal</SectionTitle>
      <Card>
        <Text style={styles.label}>Steps per day</Text>
        <TextInput
          style={styles.input}
          value={goalInput}
          onChangeText={setGoalInput}
          onBlur={commitGoal}
          keyboardType="number-pad"
          returnKeyType="done"
          onSubmitEditing={commitGoal}
        />
      </Card>

      <SectionTitle>All-day tracking</SectionTitle>
      <Card>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: spacing.md }}>
            <Text style={styles.label}>Track everyday movement</Text>
            <Text style={styles.helpText}>
              Reads your hourly step history when you open the app, plus once a day in the
              background. No live session, no extra battery use.
            </Text>
          </View>
          <Switch
            value={allDay}
            onValueChange={setAllDay}
            trackColor={{ true: c.primary, false: c.neutral }}
            thumbColor={c.text}
          />
        </View>

        <View style={[styles.toggleRow, styles.toggleRowBorder]}>
          <View style={{ flex: 1, paddingRight: spacing.md }}>
            <Text style={styles.label}>Continuous GPS all day</Text>
            <Text style={styles.helpText}>
              Records a full-day route trace. Heavy battery use — most phones won't last the
              day. Only worth it if you want route detail outside workouts.
            </Text>
          </View>
          <Switch
            value={allDayGps}
            onValueChange={setAllDayGps}
            trackColor={{ true: c.accent, false: c.neutral }}
            thumbColor={c.text}
          />
        </View>

        {allDayGps && (
          <Text style={styles.warnText}>
            ⚠️ Expect roughly 3–5× faster battery drain. Your everyday movement is already
            counted without this.
          </Text>
        )}
      </Card>

      <SectionTitle>Area</SectionTitle>
      <Card style={{ padding: 0 }}>
        {AREA_OPTIONS.map((area, idx) => (
          <TouchableOpacity
            key={area.pincode}
            style={[
              styles.areaOption,
              idx !== AREA_OPTIONS.length - 1 && styles.areaOptionBorder,
            ]}
            // `zone` must move with the area — the leaderboard ranks on zone,
            // so writing the label alone leaves you competing where you left.
            onPress={() =>
              updateProfile({
                pincode: area.pincode,
                areaName: area.areaName,
                zone: area.zone,
              })
            }
          >
            <View>
              <Text style={styles.areaName}>{area.areaName}</Text>
              <Text style={styles.areaPincode}>{area.pincode}</Text>
            </View>
            {profile?.pincode === area.pincode && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>
        ))}
      </Card>

      <SectionTitle>Your plan</SectionTitle>
      <Card>
        <View style={styles.planRow}>
          <Text style={styles.label}>{monetisationActive() ? PLANS.plus.name : PLANS.free.name}</Text>
          {!monetisationActive() && <Text style={styles.planFree}>FREE</Text>}
        </View>
        <Text style={styles.helpText}>{planStatusLine()}</Text>

        <View style={styles.planList}>
          {PLUS_ENTITLEMENTS.map((e) => (
            <View key={e.key} style={styles.planItem}>
              <Text style={styles.planItemIcon}>{e.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.planItemLabel}>{e.label}</Text>
                <Text style={styles.hint}>{e.detail}</Text>
              </View>
              {!monetisationActive() && <Text style={styles.planCheck}>✓</Text>}
            </View>
          ))}
        </View>

        <Text style={styles.planNote}>
          Paying will never affect your points, tier, rank or prize eligibility — those stay
          the same for everyone, always.
        </Text>
      </Card>

      <SectionTitle>Backup & sync</SectionTitle>
      <Card>
        <Text style={styles.helpText}>
          Your profile is encrypted on this device. Connect Google Drive to keep a copy you can
          pull onto another phone.
        </Text>

        {!driveAvailable ? (
          <Text style={[styles.hint, { marginTop: spacing.md }]}>
            Not available on web — connect from the iOS or Android app.
          </Text>
        ) : driveConnected === null ? (
          <Text style={[styles.hint, { marginTop: spacing.md }]}>Checking connection…</Text>
        ) : !driveConnected ? (
          <TouchableOpacity
            style={[styles.driveButton, styles.driveButtonPrimary]}
            onPress={handleConnect}
            disabled={driveBusy !== null}
          >
            <Text style={styles.driveButtonText}>
              {driveBusy === 'connect' ? 'Connecting…' : 'Connect Google Drive'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ marginTop: spacing.md }}>
            <View style={styles.driveStatusRow}>
              <View style={styles.driveDot} />
              <Text style={styles.driveStatusText}>Connected</Text>
            </View>
            <Text style={styles.hint}>
              {lastBackupAt
                ? `Last backed up ${new Date(lastBackupAt).toLocaleString()}`
                : 'No backup yet.'}
            </Text>

            <View style={styles.driveActionsRow}>
              <TouchableOpacity
                style={[styles.driveButton, styles.driveButtonPrimary, { flex: 1 }]}
                onPress={handleBackupNow}
                disabled={driveBusy !== null}
              >
                <Text style={styles.driveButtonText}>
                  {driveBusy === 'backup' ? 'Backing up…' : 'Back up now'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.driveButton, styles.driveButtonSecondary, { flex: 1 }]}
                onPress={handleRestore}
                disabled={driveBusy !== null}
              >
                <Text style={styles.driveButtonSecondaryText}>
                  {driveBusy === 'restore' ? 'Restoring…' : 'Restore'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={handleDisconnect} disabled={driveBusy !== null}>
              <Text style={styles.driveDisconnect}>
                {driveBusy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>

      <SectionTitle>Coach</SectionTitle>
      <Card style={styles.rowCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Gentle nudges</Text>
          <Text style={styles.hint}>
            One suggestion on Today, or none — never a notification. Switch it off and the app
            stays quiet.
          </Text>
        </View>
        <Switch
          value={profile?.coachEnabled ?? true}
          onValueChange={(v) => updateProfile({ coachEnabled: v })}
          trackColor={{ false: c.neutral, true: c.primaryDim }}
          thumbColor={(profile?.coachEnabled ?? true) ? c.primary : '#888'}
        />
      </Card>

      <SectionTitle>Notifications</SectionTitle>
      <Card style={styles.rowCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Daily reminders</Text>
          <Text style={styles.hint}>Not wired up yet — toggling this won't send anything in Phase 1.</Text>
        </View>
        <Switch
          value={profile?.notificationsEnabled ?? false}
          onValueChange={(v) => updateProfile({ notificationsEnabled: v })}
          trackColor={{ false: c.neutral, true: c.primaryDim }}
          thumbColor={profile?.notificationsEnabled ? c.primary : '#888'}
        />
      </Card>

      {/* ── HOW POINTS WORK ──────────────────────────────────────────────
          Moved here from the Session screen. "Rules & fair play" below was a
          row with no onPress and nowhere to go — an empty promise pointing at
          exactly this content, so the content came to it instead. */}
      <SectionTitle>How points work</SectionTitle>
      <Card>
        {POINTS_RULES.map((r) => (
          <View key={r} style={styles.ruleRow}>
            <Text style={styles.ruleDot}>•</Text>
            <Text style={styles.ruleText}>{r}</Text>
          </View>
        ))}
        <Text style={styles.helpText}>
          Health Points are Heart + Mind + Soul. A full day is {PERFECT_DAY}, and the daily cap
          stops one huge day outweighing a month of showing up.
        </Text>
      </Card>

      <SectionTitle>About</SectionTitle>
      <Card style={{ padding: 0 }}>
        <TouchableOpacity style={[styles.linkRow, styles.areaOptionBorder]}>
          <Text style={styles.linkText}>Rules & fair play</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.linkRow, styles.areaOptionBorder]}>
          <Text style={styles.linkText}>Privacy policy</Text>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
        <View style={styles.linkRow}>
          <Text style={styles.linkText}>Version</Text>
          <Text style={styles.hint}>1.0.0 (Phase 1)</Text>
        </View>
      </Card>
    </ScreenContainer>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  themeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  themeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  themeChipText: { ...typography.captionBold, color: colors.textDim },
  title: { ...typography.h2, color: colors.text },
  label: { ...typography.bodyBold, color: colors.text },
  helpText: { ...typography.caption, color: colors.textDim, marginTop: 4 },
  warnText: { ...typography.caption, color: colors.accent, marginTop: spacing.md },
  toggleRow: { flexDirection: 'row', alignItems: 'center' },
  toggleRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  hint: { ...typography.caption, color: colors.textDim, marginTop: 2 },
  input: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    marginTop: spacing.sm,
    ...typography.body,
  },
  areaOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  areaOptionBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  areaName: { ...typography.bodyBold, color: colors.text },
  areaPincode: { ...typography.caption, color: colors.textDim },
  checkmark: { color: colors.primary, ...typography.h3 },
  rowCard: { flexDirection: 'row', alignItems: 'center' },
  ruleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: 4 },
  ruleDot: { ...typography.body, color: colors.primary },
  ruleText: { ...typography.caption, color: colors.textDim, flex: 1 },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  linkText: { ...typography.body, color: colors.text },
  chevron: { color: colors.textFaint, fontSize: 18 },

  planRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planFree: {
    ...typography.tiny,
    color: colors.bg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontWeight: '900',
  },
  planList: { marginTop: spacing.md, gap: spacing.md },
  planItem: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  planItemIcon: { fontSize: 16, width: 22 },
  planItemLabel: { ...typography.bodyBold, color: colors.text },
  planCheck: { ...typography.bodyBold, color: colors.primary },
  planNote: {
    ...typography.caption,
    color: colors.textFaint,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  driveButton: {
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  driveButtonPrimary: { backgroundColor: colors.primary },
  driveButtonSecondary: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  driveButtonText: { ...typography.bodyBold, color: colors.bg },
  driveButtonSecondaryText: { ...typography.bodyBold, color: colors.text },
  driveActionsRow: { flexDirection: 'row', gap: spacing.sm },
  driveStatusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  driveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginRight: 6,
  },
  driveStatusText: { ...typography.bodyBold, color: colors.text },
  driveDisconnect: { ...typography.caption, color: colors.danger, marginTop: spacing.md, textAlign: 'center' },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
