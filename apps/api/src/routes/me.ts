import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';
import { requireSupabase } from '../lib/supabase';
import { dbError, fail } from '../lib/http';

/**
 * GET /me — who the signed-in user is, per the server. The web app uses this
 * (not anything in the JWT or the browser) to decide which workspace to open,
 * so the role shown always matches what the API will enforce.
 */
export const meRouter = new Hono()
  .use('*', requireAuth)

  .get('/', async (c) => {
    const { userId } = c.get('auth');
    const sb = requireSupabase();

    const { data, error } = await sb
      .from('users')
      .select('id, name, email, role, requested_role, pharmacies(id, name, is_verified)')
      .eq('id', userId)
      .maybeSingle();
    if (error) return dbError(c, error.message);

    // requireAuth silently treats a missing row as a customer; here we say so instead.
    if (!data) {
      return fail(c, 404, 'NO_PROFILE', 'Signed in, but no profile exists for this account (see 0002_auth_link.sql)');
    }

    const { pharmacies, ...user } = data;
    return c.json({ user: { ...user, pharmacy: pharmacies ?? null } });
  });
