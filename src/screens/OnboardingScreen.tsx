import { useState } from 'react';
import { requestCameraAccess } from '../lib/mealCamera';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radii, spacing, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { useApp } from '../context/AppContext';
import { AREA_OPTIONS } from '../data/areas';
import { AVATAR_OPTIONS as AVATARS_FROM_IDENTITY, NICKNAME_MAX, checkNickname } from '../data/identity';
import {
  ageFromBirthYear,
  ageIsEligible,
  dailyTargetFor,
  idealDayBlurb,
} from '../data/ageTargets';

const AVATAR_OPTIONS = AVATARS_FROM_IDENTITY;

// Pilot competes at zone level; pincode is captured now so per-pincode boards
// can switch on later without re-onboarding anyone. The list is shared with
// Settings — see data/areas.ts for why that matters.



export default function OnboardingScreen() {
  const c = useTheme();
  const styles = useStyles();
  const { completeOnboarding } = useApp();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATAR_OPTIONS[0]);
  const [areaIndex, setAreaIndex] = useState(0);
  const [step, setStep] = useState(0);

  // Step 2 — age and body. Age sets the daily target (an older user's ideal day
  // is genuinely a smaller number of steps, and pretending otherwise is how
  // fitness apps push people into overexertion). Height and weight only refine
  // the effort model so points are fair across body sizes — they are never
  // shown back as a BMI, a category, or a judgment.
  const [birthYearInput, setBirthYearInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [weightInput, setWeightInput] = useState('');

  /**
   * Camera permission is asked here rather than at the first meal.
   *
   * Soul Points need a photo taken in the app, so the permission is part of
   * what the product IS — asking mid-task, the first time someone tries to log
   * lunch, turns an explanation into an interruption. It is optional: refusing
   * costs Soul Points and nothing else, and the copy says so rather than
   * implying the app won't work.
   */
  const [cameraAsked, setCameraAsked] = useState(false);
  const askCamera = async () => {
    await requestCameraAccess();
    setCameraAsked(true);
  };

  const birthYear = parseInt(birthYearInput, 10);
  const age = Number.isFinite(birthYear) ? ageFromBirthYear(birthYear) : NaN;
  const eligibility = birthYearInput.length === 4 ? ageIsEligible(age) : null;

  const heightCm = parseInt(heightInput, 10) || undefined;
  const weightKg = parseInt(weightInput, 10) || undefined;

  const nickCheck = checkNickname(name);
  const canContinueFromName = nickCheck.ok;
  const canFinish = eligibility?.ok === true;

  const previewTarget = canFinish ? dailyTargetFor(age, heightCm, weightKg) : null;

  const handleFinish = () => {
    if (!canFinish) return;
    const area = AREA_OPTIONS[areaIndex];
    const target = dailyTargetFor(age, heightCm, weightKg);
    completeOnboarding({
      // Real name isn't collected — the nickname is the whole identity.
      name: name.trim(),
      nickname: name.trim(),
      avatar,
      pincode: area.pincode,
      areaName: area.areaName,
      zone: area.zone,
      // Daily goal is derived from age, not a flat 8,000 for everyone.
      dailyGoal: target.steps,
      notificationsEnabled: false,
      birthYear,
      heightCm,
      weightKg,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Must scroll. Step 0 alone is a heading, a text field, a warning
            paragraph and a 32-avatar grid — on an iPhone 17 the Continue
            button falls below the fold, and without a ScrollView onboarding
            simply cannot be completed. It was a fixed `flex: 1` View, which
            happened to fit on the taller Android device it was tested on.
            `keyboardShouldPersistTaps` so tapping an avatar or Continue works
            on the first tap while the keyboard is still up, instead of the
            first tap only dismissing it. */}
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.brand}>StepRank</Text>
          <Text style={styles.tagline}>Compete on steps. Win as a habit, not a hero.</Text>

          {step === 0 && (
            <View style={styles.stepBlock}>
              <Text style={styles.label}>Pick your nickname</Text>
              <Text style={styles.hint}>
                This is the only name anyone else sees — on every leaderboard and in your clan.
                Your real name is never shown.
              </Text>
              <TextInput
                style={[styles.input, { marginTop: spacing.md }]}
                placeholder="e.g. DawnRunner"
                placeholderTextColor={c.textFaint}
                value={name}
                onChangeText={setName}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={NICKNAME_MAX}
                autoFocus
              />
              {name.length > 0 && !nickCheck.ok && (
                <Text style={styles.errorText}>{nickCheck.reason}</Text>
              )}
              <Text style={styles.warnText}>
                ⚠️ You can't change this later. A fixed handle is what stops people dodging a
                reputation or taking someone else's name — so choose one you'll still like.
              </Text>

              <Text style={[styles.label, { marginTop: spacing.xl }]}>Pick an avatar</Text>
              <View style={styles.avatarGrid}>
                {AVATAR_OPTIONS.map((a) => (
                  <TouchableOpacity
                    key={a}
                    style={[styles.avatarOption, avatar === a && styles.avatarOptionActive]}
                    onPress={() => setAvatar(a)}
                  >
                    <Text style={styles.avatarEmoji}>{a}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.primaryButton, !canContinueFromName && styles.buttonDisabled]}
                disabled={!canContinueFromName}
                onPress={() => setStep(1)}
              >
                <Text style={styles.primaryButtonText}>Continue</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 1 && (
            <View style={styles.stepBlock}>
              <Text style={styles.label}>Where are you based?</Text>
              <Text style={styles.hint}>
                Your pincode decides your area leaderboard. Pilot is Bengaluru-only for now.
              </Text>
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                {AREA_OPTIONS.map((area, idx) => (
                  <TouchableOpacity
                    key={area.pincode}
                    style={[styles.areaOption, areaIndex === idx && styles.areaOptionActive]}
                    onPress={() => setAreaIndex(idx)}
                  >
                    <Text style={styles.areaName}>{area.areaName}</Text>
                    <Text style={styles.areaPincode}>{area.pincode}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.stepRow}>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => setStep(0)}>
                  <Text style={styles.secondaryButtonText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.primaryButton, { flex: 1 }]} onPress={() => setStep(2)}>
                  <Text style={styles.primaryButtonText}>Continue</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBlock}>
              <Text style={styles.label}>Which year were you born?</Text>
              <Text style={styles.hint}>
                Your age sets your daily target. A good day at 55 is a different number of
                steps than at 25 — you compete against your own age group, not everyone.
              </Text>
              <TextInput
                style={[styles.input, { marginTop: spacing.md }]}
                placeholder="e.g. 1994"
                placeholderTextColor={c.textFaint}
                value={birthYearInput}
                onChangeText={(t) => setBirthYearInput(t.replace(/[^0-9]/g, '').slice(0, 4))}
                keyboardType="number-pad"
                maxLength={4}
              />
              {eligibility && !eligibility.ok && (
                <Text style={styles.errorText}>{eligibility.reason}</Text>
              )}

              <Text style={[styles.label, { marginTop: spacing.xl }]}>
                Height and weight <Text style={styles.optional}>— optional</Text>
              </Text>
              <Text style={styles.hint}>
                Used only to keep scoring fair: carrying more weight is more work for the same
                distance. StepRank never shows you a BMI, a weight category, or any comment on
                your body, and this never changes how many points you can earn.
              </Text>
              <View style={styles.pairRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Height (cm)"
                  placeholderTextColor={c.textFaint}
                  value={heightInput}
                  onChangeText={(t) => setHeightInput(t.replace(/[^0-9]/g, '').slice(0, 3))}
                  keyboardType="number-pad"
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Weight (kg)"
                  placeholderTextColor={c.textFaint}
                  value={weightInput}
                  onChangeText={(t) => setWeightInput(t.replace(/[^0-9]/g, '').slice(0, 3))}
                  keyboardType="number-pad"
                />
              </View>

              {previewTarget && (
                <View style={styles.previewCard}>
                  <Text style={styles.previewLabel}>YOUR IDEAL DAY</Text>
                  <Text style={styles.previewValue}>{idealDayBlurb(previewTarget)}</Text>
                  <Text style={styles.previewNote}>
                    That's a full day, not a ceiling. Going further still earns — points keep
                    climbing past it, up to a daily cap.
                  </Text>
                </View>
              )}

              <Text style={[styles.label, { marginTop: spacing.xl }]}>
                Meal photos <Text style={styles.optional}>— optional</Text>
              </Text>
              <Text style={styles.hint}>
                Soul Points come from photographing a meal in the app. Nothing is read from the
                picture, no meal is ever graded, and every one is worth the same. Say no and
                everything else works exactly the same — you just won't earn that pillar.
              </Text>
              <TouchableOpacity
                style={[styles.secondaryButton, { marginTop: spacing.md, alignSelf: 'flex-start' }]}
                onPress={askCamera}
              >
                <Text style={styles.secondaryButtonText}>
                  {cameraAsked ? '✓ Camera answered' : 'Allow camera'}
                </Text>
              </TouchableOpacity>

              <View style={styles.stepRow}>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => setStep(1)}>
                  <Text style={styles.secondaryButtonText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryButton, { flex: 1 }, !canFinish && styles.buttonDisabled]}
                  disabled={!canFinish}
                  onPress={handleFinish}
                >
                  <Text style={styles.primaryButtonText}>Start walking</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  brand: { ...typography.h1, color: colors.primary },
  tagline: { ...typography.body, color: colors.textDim, marginTop: spacing.xs, marginBottom: spacing.xl },
  stepBlock: { marginTop: spacing.md },
  label: { ...typography.bodyBold, color: colors.text, marginBottom: spacing.sm },
  hint: { ...typography.caption, color: colors.textDim },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    ...typography.body,
  },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  avatarOption: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '26',
  },
  avatarEmoji: { fontSize: 26 },
  areaOption: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  areaOptionActive: {
    borderColor: colors.primary,
  },
  areaName: { ...typography.bodyBold, color: colors.text },
  areaPincode: { ...typography.caption, color: colors.textDim },
  stepRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  primaryButtonText: { ...typography.bodyBold, color: colors.bg },
  buttonDisabled: { opacity: 0.4 },
  secondaryButton: {
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: { ...typography.bodyBold, color: colors.textDim },

  optional: { ...typography.caption, color: colors.textFaint },
  errorText: { ...typography.caption, color: colors.danger, marginTop: spacing.sm },
  warnText: {
    ...typography.caption,
    color: colors.accent,
    marginTop: spacing.md,
    lineHeight: 17,
  },
  pairRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  previewCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.primary + '55',
    padding: spacing.md,
  },
  previewLabel: { ...typography.label, color: colors.textFaint },
  previewValue: { ...typography.bodyBold, color: colors.primary, marginTop: 4 },
  previewNote: { ...typography.caption, color: colors.textFaint, marginTop: spacing.sm },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
