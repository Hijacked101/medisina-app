import { Hono } from 'hono';
import { PublishStockRequest, StockSearchQuery, UpdateStockRequest } from '@medisina/shared';
import { requireAuth, requirePharmacy, requireRole } from '../middleware/auth';
import { requireSupabase } from '../lib/supabase';
import { dbError, fail, readBody } from '../lib/http';
import { isPharmacyStaff } from '../lib/access';

/**
 * Stock read + pharmacist Picture-to-Stock publish.
 * Reference route for the pattern every other route should copy:
 *   validate with shared zod schema → authorize via requireRole → act → audit.
 */
export const stockRouter = new Hono()
  .use('*', requireAuth)

  /** GET /stock?q=amlodipine — role-scoped inventory search. */
  .get('/', requireRole('customer', 'pharmacist', 'admin'), async (c) => {
    const auth = c.get('auth');
    const pharmacistPharmacyId = auth.role === 'pharmacist' ? auth.pharmacyId : null;
    const parsedQuery = StockSearchQuery.safeParse({ q: c.req.query('q') });
    if (!parsedQuery.success) {
      return fail(c, 400, 'VALIDATION', parsedQuery.error.issues[0]?.message ?? 'Invalid search');
    }
    if (auth.role === 'pharmacist' && !pharmacistPharmacyId) {
      return fail(c, 403, 'NO_PHARMACY', 'No verified pharmacy linked to this account');
    }

    const sb = requireSupabase();
    let query = sb
      .from('store_inventory')
      .select('*, pharmacies!inner(name, address, lat, lng, is_verified), medicines!inner(*)')
      .order('confirmed_at', { ascending: false });

    if (pharmacistPharmacyId) query = query.eq('pharmacy_id', pharmacistPharmacyId);
    if (auth.role === 'customer') query = query.eq('pharmacies.is_verified', true);

    const search = parsedQuery.data.q;
    if (search) {
      const escaped = search.replace(/[\\%_"]/g, '\\$&');
      const pattern = `"%${escaped}%"`;
      query = query.or(
        `generic_name.ilike.${pattern},brand_name.ilike.${pattern}`,
        { foreignTable: 'medicines' }
      );
    }

    const { data, error } = await query;
    if (error) return dbError(c, error.message);
    return c.json({ items: data ?? [] });
  })

  /** POST /stock — pharmacist publishes shelf photo → editable inventory. */
  .post('/', requireRole('pharmacist', 'admin'), requirePharmacy, async (c) => {
    const auth = c.get('auth');
    const body = await readBody(c, PublishStockRequest);
    if (!body.ok) return body.res;
    const parsed = { data: body.data };

    // A pharmacist can only publish to their own botica.
    if (!isPharmacyStaff(auth, parsed.data.pharmacy_id)) {
      return fail(c, 403, 'FORBIDDEN', 'You can only publish stock to your own botica');
    }

    const sb = requireSupabase();

    // Resolve the medicine name to a real row: look up by generic name,
    // create it if the catalog doesn't have it yet. store_inventory.medicine_id
    // is a UUID FK — never store the raw name here.
    const catalogFields = {
      ...(body.data.generic_name !== undefined ? { generic_name: body.data.generic_name } : {}),
      ...(body.data.brand_name !== undefined ? { brand_name: body.data.brand_name } : {}),
      ...(body.data.dosage_form !== undefined ? { form: body.data.dosage_form } : {}),
      ...(body.data.rx_required !== undefined ? { is_rx_required: body.data.rx_required } : {}),
    };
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
        .insert({
          generic_name: parsed.data.generic_name ?? parsed.data.med_name,
          dosage_strength: null,
          form: body.data.dosage_form ?? null,
          brand_name: body.data.brand_name ?? null,
          is_rx_required: body.data.rx_required ?? true,
        })
        .select('id')
        .single();
      if (createErr) return c.json({ error: createErr.message, code: 'DB_ERROR' }, 500);
      medicineId = createdMed.id as string;
    } else if (Object.keys(catalogFields).length > 0) {
      const { error: medErr } = await sb.from('medicines').update(catalogFields).eq('id', medicineId);
      if (medErr) return c.json({ error: medErr.message, code: 'DB_ERROR' }, 500);
    }

    // store_inventory is unique (pharmacy_id, medicine_id): republishing an item
    // updates its row instead of failing with a duplicate-key 500.
    const { data, error } = await sb
      .from('store_inventory')
      .upsert(
        {
          pharmacy_id: parsed.data.pharmacy_id,
          medicine_id: medicineId,
          stock_count: parsed.data.stock_count,
          unit_price: parsed.data.unit_price,
          recommended_dosage: parsed.data.dosage,
          photo_url: parsed.data.photo_url ?? null,
          packaging_unit: body.data.packaging_unit ?? null,
          batch_number: body.data.batch_number ?? null,
          expires_at: body.data.expires_at ?? null,
          reorder_threshold: body.data.reorder_threshold ?? 10,
          confirmed_at: new Date().toISOString(),
        },
        { onConflict: 'pharmacy_id,medicine_id' }
      )
      .select()
      .single();

    if (error) return c.json({ error: error.message, code: 'DB_ERROR' }, 500);

    // First publish of this item gets its shelf code (STK-XXXX). A rare
    // collision on the unique column retries with a fresh number.
    let item = data;
    if (!item.stock_code) {
      for (let attempt = 0; attempt < 3 && item.stock_code == null; attempt++) {
        const code = `STK-${Math.floor(1000 + Math.random() * 9000)}`;
        const { data: coded, error: codeErr } = await sb
          .from('store_inventory')
          .update({ stock_code: code })
          .eq('id', item.id)
          .is('stock_code', null)
          .select()
          .maybeSingle();
        if (codeErr && codeErr.code !== '23505') return dbError(c, codeErr.message);
        if (coded) item = coded;
      }
    }
    if (!item.stock_code) return dbError(c, 'Could not assign a stock code to this inventory item');

    const { data: publishedItem, error: publishedItemErr } = await sb
      .from('store_inventory')
      .select('*, pharmacies!inner(name, address, lat, lng, is_verified), medicines!inner(*)')
      .eq('id', item.id)
      .single();
    if (publishedItemErr) return dbError(c, publishedItemErr.message);

    c.set('auditRecordId', publishedItem.id as string);
    return c.json({ item: publishedItem }, 201);
  })

  /** PATCH /stock/:id — pharmacist adjusts count / price / dosage. Re-stamps freshness. */
  .patch('/:id', requireRole('pharmacist', 'admin'), requirePharmacy, async (c) => {
    const auth = c.get('auth');
    const id = c.req.param('id');
    const body = await readBody(c, UpdateStockRequest);
    if (!body.ok) return body.res;

    const sb = requireSupabase();
    const { data: item, error: loadErr } = await sb
      .from('store_inventory')
      .select('pharmacy_id')
      .eq('id', id)
      .maybeSingle();
    if (loadErr) return dbError(c, loadErr.message);
    if (!item) return fail(c, 404, 'NOT_FOUND', 'Stock item not found');
    if (!isPharmacyStaff(auth, item.pharmacy_id as string)) {
      return fail(c, 403, 'FORBIDDEN', 'This item belongs to another botica');
    }

    const { data, error } = await sb
      .from('store_inventory')
      .update({ ...body.data, confirmed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) return dbError(c, error.message);
    c.set('auditRecordId', id);
    return c.json({ item: data });
  });
