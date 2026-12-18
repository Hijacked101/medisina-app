import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-side Supabase client (service role). Used only inside the API —
 * never shipped to the browser. RLS still applies as defence-in-depth, but
 * business rules are enforced here (see docs/architecture.md).
 *
 * Throws when no project is provisioned yet so routes fail loudly with a
 * clear message rather than silently null-dereferencing. `/health` reports
 * provisioning state without calling this.
 */
const url = process.env.SUPABASE_URL ?? '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key) : null;

/** Returns a configured client or throws (routes return 503 via index.ts error handler). */
export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see apps/api/.env.example).'
    );
  }
  return supabase;
}
