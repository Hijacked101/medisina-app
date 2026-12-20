import { Hono } from 'hono';
import { ListMessagesQuery, SendMessageRequest } from '@medisina/shared';
import { requireAuth } from '../middleware/auth';
import { requireSupabase } from '../lib/supabase';
import { dbError, fail, readBody } from '../lib/http';
import { canUseThread } from '../lib/access';

/**
 * Order chat. Two isolated channels per order: pharmacist_to_customer and
 * driver_to_customer. Realtime delivery (B10) comes later; this is the
 * persistence + access-control half, so clients can poll until then.
 */
export const messageRouter = new Hono()
  .use('*', requireAuth)

  /** GET /messages?order_id=&channel= — oldest first. */
  .get('/', async (c) => {
    const auth = c.get('auth');
    const query = ListMessagesQuery.safeParse({
      order_id: c.req.query('order_id'),
      channel: c.req.query('channel'),
    });
    if (!query.success) return fail(c, 400, 'VALIDATION', 'order_id and channel are required');

    const sb = requireSupabase();
    const { data: order, error: orderErr } = await sb
      .from('orders_reservations')
      .select('user_id, pharmacy_id, driver_id')
      .eq('id', query.data.order_id)
      .maybeSingle();
    if (orderErr) return dbError(c, orderErr.message);
    if (!order) return fail(c, 404, 'NOT_FOUND', 'Order not found');
    if (!canUseThread(auth, order, query.data.channel)) return fail(c, 403, 'FORBIDDEN', 'Forbidden');

    const { data, error } = await sb
      .from('chat_messages')
      .select('*')
      .eq('order_id', query.data.order_id)
      .eq('channel', query.data.channel)
      .order('sent_at', { ascending: true })
      .limit(200);
    if (error) return dbError(c, error.message);
    return c.json({ messages: data ?? [] });
  })

  /** POST /messages — sender is always the JWT user, never the body. */
  .post('/', async (c) => {
    const auth = c.get('auth');
    const body = await readBody(c, SendMessageRequest);
    if (!body.ok) return body.res;

    const sb = requireSupabase();
    const { data: order, error: orderErr } = await sb
      .from('orders_reservations')
      .select('user_id, pharmacy_id, driver_id')
      .eq('id', body.data.order_id)
      .maybeSingle();
    if (orderErr) return dbError(c, orderErr.message);
    if (!order) return fail(c, 404, 'NOT_FOUND', 'Order not found');
    if (!canUseThread(auth, order, body.data.channel)) return fail(c, 403, 'FORBIDDEN', 'Forbidden');

    const { data, error } = await sb
      .from('chat_messages')
      .insert({
        order_id: body.data.order_id,
        sender_id: auth.userId,
        channel: body.data.channel,
        message: body.data.message,
      })
      .select()
      .single();
    if (error) return dbError(c, error.message);
    c.set('auditRecordId', data.id as string);
    return c.json({ message: data }, 201);
  });
