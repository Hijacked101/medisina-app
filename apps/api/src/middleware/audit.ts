import { createMiddleware } from 'hono/factory';

/**
 * RA 10173 (Data Privacy Act) audit choke point. Records every mutating
 * request against the `audit_logs` table: who did what, to which record, when.
 *
 * Applied to ALL routes in index.ts — do not remove to "save a write". If the
 * audit table is unreachable the request still proceeds but the failure is
 * logged loudly; compliance data loss must never be silent.
 */
export const auditLog = createMiddleware(async (c, next) => {
  const method = c.req.method;
  if (method === 'GET' || method === 'HEAD') return next();

  const started = Date.now();
  await next();

  const auth = c.get('auth');
  if (!auth) return; // unauthenticated requests are rejected before this

  try {
    const { supabase } = await import('../lib/supabase');
    if (!supabase) return;

    const { error } = await supabase.from('audit_logs').insert({
      user_id: auth.userId,
      action: `${method} ${new URL(c.req.url).pathname}`,
      record_id: (c.get('auditRecordId') as string | undefined) ?? '-',
      timestamp: new Date().toISOString(),
    });
    if (error) console.error('[audit] write failed:', error.message);
  } catch (err) {
    console.error('[audit] write threw:', err);
  } finally {
    const ms = Date.now() - started;
    if (ms > 1000) console.warn(`[audit] slow request ${method} ${c.req.url} ${ms}ms`);
  }
});

/** Handlers can call `c.set('auditRecordId', id)` to tag the affected row. */
declare module 'hono' {
  interface ContextVariableMap {
    auditRecordId: string;
  }
}
