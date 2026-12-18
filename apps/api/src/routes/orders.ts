import { Hono } from 'hono';
import { CreateOrderRequest, VerifyOrderRequest } from '@medisina/shared';
import { requireAuth, requireRole } from '../middleware/auth';
import { requireSupabase } from '../lib/supabase';

/**
 * Pre-orders & reseta verification. Prescription (Rx) items MUST pass through
 * pharmacist verification before dispatch — enforced here, not in the UI
 * (FDA Advisory 2019-154: online ordering is an extension of a licensed botica).
 */
export const orderRouter = new Hono()
  .use('*', requireAuth)

  /** POST /orders — customer places a pre-order (optionally with reseta photo). */
  .post('/', async (c) => {
    const auth = c.get('auth');
    const body = await c.req.json().catch(() => null);
    const parsed = CreateOrderRequest.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid body', code: 'VALIDATION' }, 400);
    }

    const sb = requireSupabase();
    const orderNumber = `#MDS-${Date.now().toString().slice(-5)}`;
    const { data, error } = await sb
      .from('orders_reservations')
      .insert({
        order_number: orderNumber,
        user_id: auth.userId,
        pharmacy_id: parsed.data.pharmacy_id,
        rx_image_url: parsed.data.rx_image_url ?? null,
        status: 'pending_verification',
        delivery_step: 1,
        pickup_pin: String(1000 + Math.floor(Math.random() * 9000)),
      })
      .select()
      .single();

    if (error) return c.json({ error: error.message, code: 'DB_ERROR' }, 500);
    c.set('auditRecordId', data.id as string);
    return c.json({ order: data }, 201);
  })

  /** POST /orders/:id/verify — pharmacist verifies reseta → unlocks dispatch. */
  .post('/:id/verify', requireRole('pharmacist', 'admin'), async (c) => {
    const orderId = c.req.param('id');
    const body = await c.req.json().catch(() => null);
    const parsed = VerifyOrderRequest.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid body', code: 'VALIDATION' }, 400);
    }

    const sb = requireSupabase();
    const { data, error } = await sb
      .from('orders_reservations')
      .update({ status: parsed.data.verified ? 'verified' : 'cancelled' })
      .eq('id', orderId)
      .select()
      .single();

    if (error) return c.json({ error: error.message, code: 'DB_ERROR' }, 500);
    c.set('auditRecordId', orderId);
    return c.json({ order: data });
  });
