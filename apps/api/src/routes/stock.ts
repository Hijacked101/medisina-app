import { Hono } from 'hono';
import { z } from 'zod';
import { PublishStockRequest, PingRequest } from '@medisina/shared';
import { requireAuth, requireRole } from '../middleware/auth';
import { requireSupabase } from '../lib/supabase';

/**
 * Stock read + pharmacist Picture-to-Stock publish.
 * Reference route for the pattern every other route should copy:
 *   validate with shared zod schema → authorize via requireRole → act → audit.
 */
export const stockRouter = new Hono()
  .use('*', requireAuth)

  /** GET /stock?medicine=amlodipine — patient search with freshness labels. */
  .get('/', async (c) => {
    const medicine = c.req.query('medicine')?.trim();
    const sb = requireSupabase();

    let query = sb
      .from('store_inventory')
      .select('*, pharmacies(name, address, lat, lng, is_verified), medicines(*)')
      .order('confirmed_at', { ascending: false });

    if (medicine) query = query.ilike('medicines.generic_name', `%${medicine}%`);

    const { data, error } = await query;
    if (error) return c.json({ error: error.message, code: 'DB_ERROR' }, 500);
    return c.json({ items: data ?? [] });
  })

  /** POST /stock — pharmacist publishes shelf photo → editable inventory. */
  .post('/', requireRole('pharmacist', 'admin'), async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = PublishStockRequest.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid body', code: 'VALIDATION' }, 400);
    }

    const sb = requireSupabase();

    // Resolve the medicine name to a real row: look up by generic name,
    // create it if the catalog doesn't have it yet. store_inventory.medicine_id
    // is a UUID FK — never store the raw name here.
    const { data: existingMed, error: lookupErr } = await sb
      .from('medicines')
      .select('id')
      .ilike('generic_name', parsed.data.med_name)
      .limit(1)
      .maybeSingle();
    if (lookupErr) return c.json({ error: lookupErr.message, code: 'DB_ERROR' }, 500);

    let medicineId = existingMed?.id as string | undefined;
    if (!medicineId) {
      const { data: createdMed, error: createErr } = await sb
        .from('medicines')
        .insert({ generic_name: parsed.data.med_name, is_rx_required: true })
        .select('id')
        .single();
      if (createErr) return c.json({ error: createErr.message, code: 'DB_ERROR' }, 500);
      medicineId = createdMed.id as string;
    }

    const { data, error } = await sb
      .from('store_inventory')
      .insert({
        pharmacy_id: parsed.data.pharmacy_id,
        medicine_id: medicineId,
        stock_count: parsed.data.stock_count,
        unit_price: parsed.data.unit_price,
        recommended_dosage: parsed.data.dosage,
        photo_url: parsed.data.photo_url ?? null,
        confirmed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) return c.json({ error: error.message, code: 'DB_ERROR' }, 500);
    c.set('auditRecordId', data.id as string);
    return c.json({ item: data }, 201);
  })

  /** POST /pings — patient pings a botica for live confirmation (<5m SLA). */
  .post('/ping', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = PingRequest.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid inventory_id', code: 'VALIDATION' }, 400);
    }

    const sb = requireSupabase();
    const { data, error } = await sb
      .from('stock_pings')
      .insert({ inventory_id: parsed.data.inventory_id, status: 'pending' })
      .select()
      .single();

    if (error) return c.json({ error: error.message, code: 'DB_ERROR' }, 500);
    c.set('auditRecordId', data.id as string);
    return c.json({ ping: data }, 201);
  });
