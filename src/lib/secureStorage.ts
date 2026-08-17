import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cross-platform secure key-value storage.
 *
 * On iOS and Android this is backed by the OS Keychain / Keystore via
 * expo-secure-store — encrypted at rest, sandboxed to this app, and not
 * readable by other apps, a file browser, or an unencrypted device backup.
 * This is a meaningful step up from the plain AsyncStorage (unencrypted
 * JSON on disk) the profile used to be stored in.
 *
 * The web build has no Keychain equivalent, so it falls back to
 * AsyncStorage (browser storage) — fine for local dev, but it's why the
 * Google Drive sync feature (googleDrive.ts) is native-only for now: we
 * don't want to imply web has the same security guarantee.
 */
const NATIVE = Platform.OS === 'ios' || Platform.OS === 'android';

export async function secureGet(key: string): Promise<string | null> {
  if (NATIVE) return SecureStore.getItemAsync(key);
  return AsyncStorage.getItem(key);
}

export async function secureSet(key: string, value: string): Promise<void> {
  if (NATIVE) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

export async function secureRemove(key: string): Promise<void> {
  if (NATIVE) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}
