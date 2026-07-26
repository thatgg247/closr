import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// These come from the .env file at the project root (EXPO_PUBLIC_ vars are
// bundled into the app). See docs/SETUP.md — you paste your two Supabase
// values there and never touch this file.
const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

/** The project URL (used to build webhook links in the HQ tab). */
export const projectUrl = supabaseUrl;

/** True when both Supabase values were present at build time. */
export const isConfigured =
  supabaseUrl.startsWith('https://') && supabaseAnonKey.length > 20;

if (!isConfigured) {
  console.warn(
    'CLOSR: Missing Supabase keys. Locally: copy .env.example to .env. ' +
      'On Render: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, ' +
      'then Manual Deploy → Clear build cache & deploy.'
  );
}

// Placeholder values keep createClient from crashing the whole app when the
// keys are missing — App.tsx shows a readable setup screen instead.
export const supabase = createClient(
  isConfigured ? supabaseUrl : 'https://not-configured.supabase.co',
  isConfigured ? supabaseAnonKey : 'not-configured',
  {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
