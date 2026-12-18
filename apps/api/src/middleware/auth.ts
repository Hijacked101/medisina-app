import { createMiddleware } from 'hono/factory';
import type { UserRole } from '@medisina/shared';

export type AuthContext = {
  userId: string;
  role: UserRole;
};

declare module 'hono' {
  interface ContextVariableMap {
    auth: AuthContext;
  }
}

/**
 * Verifies the Supabase JWT from the Authorization header and injects
 * `c.set('auth', { userId, role })` for downstream handlers.
 *
 * This is the ONLY place identity is established. Route handlers must read
 * `c.get('auth')` — never trust a user id sent in the request body.
 */
export const requireAuth = createMiddleware(async (c, next): Promise<Response | void> => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return c.json({ error: 'Missing bearer token', code: 'UNAUTHENTICATED' }, 401);
  }

  const { supabase } = await import('../lib/supabase');
  if (!supabase) {
    return c.json({ error: 'Auth unavailable — Supabase not configured', code: 'AUTH_UNAVAILABLE' }, 503);
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return c.json({ error: 'Invalid token', code: 'UNAUTHENTICATED' }, 401);
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', data.user.id)
    .single();

  c.set('auth', { userId: data.user.id, role: (profile?.role as UserRole) ?? 'customer' });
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
