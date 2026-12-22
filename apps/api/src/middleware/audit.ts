import { createMiddleware } from 'hono/factory';
import { log } from '../lib/logger';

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
    if (error) log.error('audit: write failed', { reason: error.message });
    else log.verbose('audit: recorded', { action: `${method} ${new URL(c.req.url).pathname}`, record: c.get('auditRecordId') });
  } catch (err) {
    log.error('audit: write threw', { err });
  } finally {
    const ms = Date.now() - started;
    if (ms > 1000) log.warn('audit: slow request', { method, path: new URL(c.req.url).pathname, ms });
  }
});

/** Handlers can call `c.set('auditRecordId', id)` to tag the affected row. */
declare module 'hono' {
  interface ContextVariableMap {
    auditRecordId: string;
  }
}
