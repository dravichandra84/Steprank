import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { secureGet, secureSet, secureRemove } from './secureStorage';
import { UserProfile } from '../types';
import { Ledger, ledgerForBackup, restoreLedger } from './ledger';

// Required once per app cold start so the OAuth browser tab can hand
// control back to the app (see expo-web-browser docs).
WebBrowser.maybeCompleteAuthSession();

/**
 * Google Drive backup/restore for the user's profile.
 *
 * ONE-TIME SETUP REQUIRED — see GOOGLE_DRIVE_SETUP.md at the repo root.
 * Until real client IDs are pasted in below, every function here throws a
 * clear "not configured yet" error instead of silently failing. This also
 * cannot run inside Expo Go — Google no longer allows sign-in from Expo
 * Go's shared app identity, so it needs a custom EAS development build
 * (same one-time step the app will eventually need anyway to ship to the
 * stores — see app-roadmap.md).
 *
 * Design choices, and why:
 * - Scope is `drive.file` only — the app can see/edit only files IT
 *   created, never the rest of the user's Drive. Keeps the OAuth consent
 *   screen out of Google's "sensitive scope" verification queue while the
 *   app has a handful of test users.
 * - One JSON file, `steprank-backup.json`, holds the whole backup. It's a
 *   normal Drive file (not the hidden appDataFolder), so the user can
 *   literally open it in Drive and see what's stored — no black box.
 * - Only UserProfile is backed up right now, because it's the only thing
 *   Phase 1 actually persists. Badges/streaks/leaderboards are generated
 *   mock data, not real history yet — nothing there to sync.
 */

// Paste your own values from Google Cloud Console here (see
// GOOGLE_DRIVE_SETUP.md). These are OAuth *client IDs*, not secrets — safe
// to have in the app bundle, same as any mobile OAuth client ID.
const GOOGLE_IOS_CLIENT_ID = '';
const GOOGLE_ANDROID_CLIENT_ID = '';

const DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
const BACKUP_FILE_NAME = 'steprank-backup.json';

const TOKENS_KEY = 'steprank.googleDrive.tokens.v1';
const FILE_ID_KEY = 'steprank.googleDrive.fileId.v1';
const LAST_BACKUP_KEY = 'steprank.googleDrive.lastBackupAt.v1';

interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number | null; // epoch seconds, null = provider didn't say
}

export class GoogleDriveNotConfiguredError extends Error {
  constructor() {
    super(
      "Google Drive isn't set up yet. Follow GOOGLE_DRIVE_SETUP.md to create a Google Cloud project and paste your client IDs into src/lib/googleDrive.ts."
    );
    this.name = 'GoogleDriveNotConfiguredError';
  }
}

function clientId(): string {
  const id = Platform.OS === 'ios' ? GOOGLE_IOS_CLIENT_ID : GOOGLE_ANDROID_CLIENT_ID;
  if (!id) throw new GoogleDriveNotConfiguredError();
  return id;
}

function redirectUri(): string {
  return AuthSession.makeRedirectUri({ scheme: 'steprank' });
}

async function readTokens(): Promise<StoredTokens | null> {
  const raw = await secureGet(TOKENS_KEY);
  return raw ? JSON.parse(raw) : null;
}

async function writeTokens(tokens: StoredTokens): Promise<void> {
  await secureSet(TOKENS_KEY, JSON.stringify(tokens));
}

/** Whether the user has connected Google Drive on this device. */
export async function isConnected(): Promise<boolean> {
  return (await readTokens()) !== null;
}

export async function getLastBackupAt(): Promise<string | null> {
  return secureGet(LAST_BACKUP_KEY);
}

/**
 * Runs the Google OAuth consent flow in a browser sheet and stores the
 * resulting tokens. Throws GoogleDriveNotConfiguredError until client IDs
 * are filled in above.
 */
export async function connect(): Promise<void> {
  const request = new AuthSession.AuthRequest({
    clientId: clientId(),
    scopes: SCOPES,
    redirectUri: redirectUri(),
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    // access_type=offline + prompt=consent is what makes Google actually
    // hand back a refresh_token (otherwise only on the very first consent).
    extraParams: { access_type: 'offline', prompt: 'consent' },
  });

  const result = await request.promptAsync(DISCOVERY);
  if (result.type !== 'success') {
    if (result.type === 'cancel' || result.type === 'dismiss') {
      throw new Error('Sign-in was cancelled.');
    }
    throw new Error('Google sign-in failed. Please try again.');
  }

  const tokenResponse = await AuthSession.exchangeCodeAsync(
    {
      clientId: clientId(),
      code: result.params.code,
      redirectUri: request.redirectUri!,
      extraParams: { code_verifier: request.codeVerifier ?? '' },
    },
    DISCOVERY
  );

  await writeTokens({
    accessToken: tokenResponse.accessToken,
    refreshToken: tokenResponse.refreshToken,
    expiresAt: tokenResponse.expiresIn
      ? Math.floor(Date.now() / 1000) + tokenResponse.expiresIn
      : null,
  });
}

/** Disconnects Drive and forgets everything stored locally about it. */
export async function disconnect(): Promise<void> {
  const tokens = await readTokens();
  if (tokens) {
    try {
      await AuthSession.revokeAsync({ clientId: clientId(), token: tokens.accessToken }, DISCOVERY);
    } catch {
      // Best-effort — still clear local state even if the revoke call fails
      // (e.g. offline, or the token already expired).
    }
  }
  await secureRemove(TOKENS_KEY);
  await secureRemove(FILE_ID_KEY);
  await secureRemove(LAST_BACKUP_KEY);
}

async function getValidAccessToken(): Promise<string> {
  const tokens = await readTokens();
  if (!tokens) throw new Error('Google Drive isn\'t connected yet.');

  const stillFresh = !tokens.expiresAt || tokens.expiresAt - 60 > Math.floor(Date.now() / 1000);
  if (stillFresh) return tokens.accessToken;

  if (!tokens.refreshToken) {
    // No refresh token and the access token is stale — the user has to
    // reconnect. Clear state so isConnected() reflects reality.
    await secureRemove(TOKENS_KEY);
    throw new Error('Your Google Drive connection expired. Please reconnect.');
  }

  const refreshed = await AuthSession.refreshAsync(
    { clientId: clientId(), refreshToken: tokens.refreshToken },
    DISCOVERY
  );
  const next: StoredTokens = {
    accessToken: refreshed.accessToken,
    refreshToken: refreshed.refreshToken ?? tokens.refreshToken,
    expiresAt: refreshed.expiresIn ? Math.floor(Date.now() / 1000) + refreshed.expiresIn : null,
  };
  await writeTokens(next);
  return next.accessToken;
}

async function driveFetch(accessToken: string, url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Google Drive request failed (${res.status}): ${body.slice(0, 200)}`);
  }
  return res;
}

/** Finds the app's backup file in Drive, creating it if it doesn't exist yet. */
async function ensureBackupFileId(accessToken: string): Promise<string> {
  const cached = await secureGet(FILE_ID_KEY);
  if (cached) return cached;

  const query = encodeURIComponent(`name = '${BACKUP_FILE_NAME}' and trashed = false`);
  const searchRes = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?q=${query}&spaces=drive&fields=files(id,name)`
  );
  const searchJson = await searchRes.json();
  const existing = searchJson.files?.[0]?.id as string | undefined;
  if (existing) {
    await secureSet(FILE_ID_KEY, existing);
    return existing;
  }

  const createRes = await driveFetch(
    accessToken,
    'https://www.googleapis.com/drive/v3/files',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: BACKUP_FILE_NAME, mimeType: 'application/json' }),
    }
  );
  const created = await createRes.json();
  await secureSet(FILE_ID_KEY, created.id);
  return created.id as string;
}

/** Uploads the current profile to the Drive backup file (creates it on first use). */
export async function backupProfile(profile: UserProfile): Promise<{ backedUpAt: string; days: number }> {
  const accessToken = await getValidAccessToken();
  const fileId = await ensureBackupFileId(accessToken);

  // The ledger rides along with the profile — it IS the master record of
  // Health Points, so a backup without it would be worth very little.
  const ledger = await ledgerForBackup();
  const backedUpAt = new Date().toISOString();
  const payload = JSON.stringify({ version: 2, backedUpAt, profile, ledger }, null, 2);

  await driveFetch(
    accessToken,
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    }
  );

  await secureSet(LAST_BACKUP_KEY, backedUpAt);
  return { backedUpAt, days: ledger.days };
}

/** Downloads the profile from the Drive backup file. Returns null if no backup exists yet. */
export async function restoreProfile(): Promise<{
  profile: UserProfile;
  backedUpAt: string;
  ledgerMessage?: string;
} | null> {
  const accessToken = await getValidAccessToken();

  const query = encodeURIComponent(`name = '${BACKUP_FILE_NAME}' and trashed = false`);
  const searchRes = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?q=${query}&spaces=drive&fields=files(id,name)`
  );
  const searchJson = await searchRes.json();
  const fileId = searchJson.files?.[0]?.id as string | undefined;
  if (!fileId) return null;
  await secureSet(FILE_ID_KEY, fileId);

  const contentRes = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`
  );
  const json = await contentRes.json();
  if (!json.profile) return null;

  // Restore the ledger only if it verifies and doesn't lose days — see
  // restoreLedger(). A failed check never blocks the profile restore, but the
  // user is told, because a broken chain is exactly the thing worth surfacing.
  let ledgerMessage: string | undefined;
  if (json.ledger?.entries) {
    const result = await restoreLedger({
      version: json.ledger.version ?? 1,
      entries: json.ledger.entries,
    } as Ledger);
    ledgerMessage = result.message;
  }

  return {
    profile: json.profile as UserProfile,
    backedUpAt: json.backedUpAt as string,
    ledgerMessage,
  };
}
