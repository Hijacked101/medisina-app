import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Browser Supabase client (anon key — safe to ship; RLS still applies).
 * `null` when the env vars are missing, so the app keeps working in
 * local-demo mode. The service-role key must NEVER be used here.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

export const isLive = supabase !== null;
