import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client.
 *
 * The URL and anon key come from app.json → expo.extra, so they aren't
 * hardcoded here. The anon key is safe to ship in the app — it only grants what
 * Row Level Security allows, which is why every table in schema.sql has RLS on.
 *
 * NEVER put the service_role key in the app. It bypasses RLS entirely.
 */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY || 'placeholder',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      // Required on React Native: there's no URL bar to parse a session from.
      detectSessionInUrl: false,
    },
  }
);

// ---------------------------------------------------------------------------
// Auth — phone + OTP
// ---------------------------------------------------------------------------

/** Send a 6-digit code. Phone must be E.164, e.g. +919876543210. */
export async function sendOtp(phone: string) {
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) throw error;
}

/** Verify the code and create the session. */
export async function verifyOtp(phone: string, token: string) {
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getCurrentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}
