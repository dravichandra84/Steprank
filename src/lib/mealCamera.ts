import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';

/**
 * Taking a meal photo.
 *
 * ── WHY THE CAMERA AND NOT THE PHOTO LIBRARY ──────────────────────────────
 * Soul Points require a photo taken IN THE APP — that is the whole
 * verification, and `MealPost.verification.inAppCapture` is what records it.
 * A library picker would let any saved image earn points, which turns the one
 * pillar with a human in the loop into an honour system. So this launches the
 * camera directly and never offers the roll.
 *
 * ── WHAT IT DOES NOT DO ───────────────────────────────────────────────────
 * It does not read, classify or judge the picture. Nothing in this app grades
 * a meal; every logged meal is worth the same points. The photo exists to make
 * the log verifiable, not to be assessed.
 */

/** Asked once during onboarding, so the first meal isn't also a permission prompt. */
export async function requestCameraAccess(): Promise<boolean> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  return granted;
}

export async function cameraStatus(): Promise<ImagePicker.PermissionStatus> {
  const { status } = await ImagePicker.getCameraPermissionsAsync();
  return status;
}

export interface MealShot {
  uri: string;
  takenAt: string;
}

/**
 * Open the camera and return the shot, or null if the user backed out.
 *
 * When permission was refused earlier this explains the consequence and offers
 * Settings rather than failing silently — a disabled button with no reason is
 * the thing this codebase keeps removing.
 */
export async function captureMeal(): Promise<MealShot | null> {
  const { status, canAskAgain } = await ImagePicker.getCameraPermissionsAsync();

  if (status !== 'granted') {
    const asked = canAskAgain ? await ImagePicker.requestCameraPermissionsAsync() : null;
    if (!asked?.granted) {
      Alert.alert(
        'Camera access is off',
        'Meal photos have to be taken in the app — that is what makes them count. Nothing is read from the picture and no meal is ever graded.',
        canAskAgain || Platform.OS === 'web'
          ? [{ text: 'OK' }]
          : [{ text: 'Not now', style: 'cancel' }, { text: 'Open Settings', onPress: () => Linking.openSettings() }]
      );
      return null;
    }
  }

  const result = await ImagePicker.launchCameraAsync({
    // No library fallback, and no editing step: a crop tool invites people to
    // stage the shot, and the point is a record rather than a photograph.
    allowsEditing: false,
    quality: 0.6,
    exif: false,
  });

  if (result.canceled || !result.assets?.length) return null;
  return { uri: result.assets[0].uri, takenAt: new Date().toISOString().slice(0, 19) };
}
