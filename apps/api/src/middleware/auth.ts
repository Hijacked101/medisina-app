import { createMiddleware } from 'hono/factory';
import type { UserRole } from '@medisina/shared';
import { log } from '../lib/logger';

export type AuthContext = {
  userId: string;
  role: UserRole;
  /** Botica this user staffs. Null unless that botica is_verified (FDA LTO gate). */
  pharmacyId: string | null;
};

declare module 'hono' {
  interface ContextVariableMap {
    auth: AuthContext;
  }
}

/**
 * Verifies the Supabase JWT from the Authorization header and injects
 * `c.set('auth', { userId, role, pharmacyId })` for downstream handlers.
 *
 * This is the ONLY place identity is established. Route handlers must read
 * `c.get('auth')` — never trust a user id sent in the request body.
 */
export const requireAuth = createMiddleware(async (c, next): Promise<Response | void> => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    log.verbose('auth: no bearer token');
    return c.json({ error: 'Missing bearer token', code: 'UNAUTHENTICATED' }, 401);
  }

  const { supabase } = await import('../lib/supabase');
  if (!supabase) {
    log.error('auth: Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)');
    return c.json({ error: 'Auth unavailable — Supabase not configured', code: 'AUTH_UNAVAILABLE' }, 503);
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    log.verbose('auth: token rejected', { reason: error?.message });
    return c.json({ error: 'Invalid token', code: 'UNAUTHENTICATED' }, 401);
  }

  const { data: profile, error: profileErr } = await supabase
    .from('users')
    .select('role, pharmacy_id, pharmacies(is_verified)')
    .eq('id', data.user.id)
    .single();

  if (!profile) {
    // Signed in at Supabase Auth but no public.users row (trigger missing?). Silent fallback = hard to debug.
    log.warn('auth: no users row; defaulting to customer', { user: data.user.id, reason: profileErr?.message });
  }

  const pharmacy = profile?.pharmacies as unknown as { is_verified: boolean } | null | undefined;
  const auth: AuthContext = {
    userId: data.user.id,
    role: (profile?.role as UserRole) ?? 'customer',
    pharmacyId: profile?.pharmacy_id && pharmacy?.is_verified ? (profile.pharmacy_id as string) : null,
  };
  c.set('auth', auth);
  log.verbose('auth ok', {
    user: auth.userId,
    role: auth.role,
    pharmacy: auth.pharmacyId ?? 'none',
    pharmacyUnverified: profile?.pharmacy_id && !pharmacy?.is_verified ? true : undefined,
  });
  await next();
});

/**
 * Pharmacist routes: a pharmacist must be linked to a verified botica.
 * Admin passes through (they have no botica; handlers check ownership per row).
 */
export const requirePharmacy = createMiddleware(async (c, next): Promise<Response | void> => {
  const auth = c.get('auth');
  if (auth.role !== 'admin' && !auth.pharmacyId) {
    return c.json({ error: 'No verified pharmacy linked to this account', code: 'NO_PHARMACY' }, 403);
  }
  await next();
});

/** Role gate: `requireRole('pharmacist', 'admin')`. */
export function requireRole(...roles: UserRole[]) {
  return createMiddleware(async (c, next) => {
    const auth = c.get('auth');
    if (!auth || !roles.includes(auth.role)) {
      return c.json({ error: 'Forbidden', code: 'FORBIDDEN' }, 403);
    }
    await next();
  });
}
