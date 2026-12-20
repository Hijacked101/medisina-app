import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { auditLog } from './middleware/audit';
import { healthRouter } from './routes/health';
import { stockRouter } from './routes/stock';
import { orderRouter } from './routes/orders';
import { pingRouter } from './routes/pings';
import { messageRouter } from './routes/messages';
import { reminderRouter } from './routes/reminders';
import { pharmacyRouter } from './routes/pharmacies';

/**
 * Medisina API — the thin business-logic layer between the PWAs and Supabase.
 *
 * Every write passes through here so that validation (zod, shared contract),
 * authorization (JWT → role), and audit logging (RA 10173) have exactly one
 * choke point. Components never talk to the database directly.
 */
const app = new Hono().basePath('/api');

//app.use('*', cors({ origin: (o) => o ?? '', credentials: true }));

const allowed = (process.env.ALLOWED_ORGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
app.use('*', cors({
  origin: (o) => (allowed.includes(o) ? o : ''),
  allowHeaders: ['Authorization', 'Content-Type'],
}))

app.use('*', auditLog);

app.route('/health', healthRouter);
app.route('/stock', stockRouter);
app.route('/orders', orderRouter);
app.route('/pings', pingRouter);
app.route('/messages', messageRouter);
app.route('/reminders', reminderRouter);
app.route('/pharmacies', pharmacyRouter);

app.onError((err, c) => {
  console.error('[api] unhandled error:', err);
  return c.json({ error: 'Internal server error', code: 'INTERNAL' }, 500);
});

app.notFound((c) => c.json({ error: 'Not found', code: 'NOT_FOUND' }, 404));

const port = Number(process.env.PORT ?? 8787);
console.log(`[api] Medisina API listening on :${port}`);

export default app;
