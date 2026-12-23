-- Medisina development seed — the data the app used to ship preloaded in the
-- browser now lives here, in the database. Apply AFTER migrations 0001-0005
-- (SQL editor or `supabase db reset`). Safe to re-run: it replaces its own
-- rows first.
--
-- Demo accounts (password: medisina-dev-123), ready to sign in with:
--   customer@medisina.dev   Lourdes Santos   — orders, pings, reminders
--   pharmacist@medisina.dev RPh. Elena Cruz  — approved for Botica San Jose
--   driver@medisina.dev     Marco Villanueva — approved, one active run
--
-- Not for production: the password is public by design.

begin;

-- ── clean previous seed rows (keep real accounts untouched) ────────────
delete from chat_messages
 where order_id in (select id from orders_reservations where order_number in ('#MDS-4082', '#MDS-4084', '#MDS-4085'))
    or ping_id in (select id from stock_pings where user_id in (select id from users where email like '%@medisina.dev'));
delete from orders_reservations where order_number in ('#MDS-4082', '#MDS-4084', '#MDS-4085');
delete from stock_pings        where user_id in (select id from users where email like '%@medisina.dev');
delete from medication_schedules where user_id in (select id from users where email like '%@medisina.dev');
delete from audit_logs         where user_id in (select id from users where email like '%@medisina.dev');
delete from store_inventory    where stock_code in ('STK-1001', 'STK-1002', 'STK-1003', 'STK-1004', 'STK-1005', 'STK-1006');
delete from medicines          where generic_name in ('Amlodipine', 'Metformin', 'Losartan', 'Amoxicillin', 'Paracetamol', 'Cetirizine');
delete from pharmacies         where fda_lto_number in ('LTO-SEED-001', 'LTO-SEED-002', 'LTO-SEED-003');
delete from users              where email like '%@medisina.dev';
delete from auth.users         where email like '%@medisina.dev';

-- ── demo accounts (the 0004 trigger creates each users row) ────────────
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
   'customer@medisina.dev', extensions.crypt('medisina-dev-123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"name":"Lourdes Santos"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
   'pharmacist@medisina.dev', extensions.crypt('medisina-dev-123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"name":"RPh. Elena Cruz","requested_role":"pharmacist"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
   'driver@medisina.dev', extensions.crypt('medisina-dev-123', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"name":"Marco Villanueva","requested_role":"driver"}', now(), now());

-- ── the dataset itself ─────────────────────────────────────────────────
do $$
declare
  v_customer    uuid;
  v_pharmacist  uuid;
  v_driver      uuid;
  v_botica1     uuid;
  v_botica2     uuid;
  v_botica3     uuid;
  v_med_amlo    uuid;
  v_med_meto    uuid;
  v_med_losa    uuid;
  v_med_amox    uuid;
  v_med_para    uuid;
  v_inv_amlo    uuid;
  v_inv_losa    uuid;
  v_inv_meto    uuid;
begin
  select id into v_customer   from users where email = 'customer@medisina.dev';
  select id into v_pharmacist from users where email = 'pharmacist@medisina.dev';
  select id into v_driver     from users where email = 'driver@medisina.dev';

  -- ── boticas along the Sayre Highway ─────────────────────────────────
  insert into pharmacies (name, address, location, fda_lto_number, pharmacist_prc_id, is_verified)
  values
    ('Botica San Jose', 'Sayre Hwy, Poblacion, Maramag', st_point(124.9990, 7.7510)::geography, 'LTO-SEED-001', 'PRC-SEED-001', true),
    ('Sayre Highway Pharmacy', 'Sayre Hwy, Valencia', st_point(125.0520, 7.9000)::geography, 'LTO-SEED-002', 'PRC-SEED-002', true),
    ('Musuan Botica', 'Sayre Hwy, Dologon, Maramag', st_point(125.0230, 7.7240)::geography, 'LTO-SEED-003', 'PRC-SEED-003', true);
  select id into v_botica1 from pharmacies where fda_lto_number = 'LTO-SEED-001';
  select id into v_botica2 from pharmacies where fda_lto_number = 'LTO-SEED-002';
  select id into v_botica3 from pharmacies where fda_lto_number = 'LTO-SEED-003';

  -- Approve the seeded staff (same statement as ADR-0006 / run-the-app.md).
  update users set role = 'pharmacist', requested_role = null, pharmacy_id = v_botica1
    where id = v_pharmacist;
  update users set role = 'driver', requested_role = null where id = v_driver;

  -- ── medicine catalog ────────────────────────────────────────────────
  insert into medicines (generic_name, brand_name, dosage_strength, form, is_rx_required) values
    ('Amlodipine', null, '5mg', 'Tablet', true),
    ('Metformin', null, '500mg', 'Tablet', true),
    ('Losartan', null, '50mg', 'Tablet', true),
    ('Amoxicillin', null, '500mg', 'Capsule', true),
    ('Paracetamol', null, '500mg', 'Tablet', false),
    ('Cetirizine', 'Alnix', '10mg', 'Tablet', false);
  select id into v_med_amlo from medicines where generic_name = 'Amlodipine';
  select id into v_med_meto from medicines where generic_name = 'Metformin';
  select id into v_med_losa from medicines where generic_name = 'Losartan';
  select id into v_med_amox from medicines where generic_name = 'Amoxicillin';
  select id into v_med_para from medicines where generic_name = 'Paracetamol';

  -- ── shelf stock (FEFO details, fresh confirmations) ─────────────────
  insert into store_inventory (pharmacy_id, medicine_id, stock_code, stock_count, unit_price, recommended_dosage, packaging_unit, batch_number, reorder_threshold, expires_at, confirmed_at) values
    (v_botica1, v_med_amlo, 'STK-1001', 42, 6.50,  '1 tablet once daily at 8:00 PM',  'Per Tab/Cap', 'BN-2601', 15, '2027-09-30', now() - interval '4 minutes'),
    (v_botica2, v_med_amlo, 'STK-1002',  5, 7.00,  '1 tablet daily',                  'Per Tab/Cap', 'BN-2602', 15, '2027-10-15', now() - interval '18 minutes'),
    (v_botica1, v_med_meto, 'STK-1003', 80, 5.50,  '1 tablet after dinner · 7:30 PM', 'Per Tab/Cap', 'BN-2604', 15, '2027-11-15', now() - interval '6 minutes'),
    (v_botica3, v_med_losa, 'STK-1004', 36, 7.50,  '1 tablet every morning',          'Per Tab/Cap', 'BN-2605', 15, '2027-08-31', now() - interval '12 minutes'),
    (v_botica2, v_med_amox, 'STK-1005', 24, 12.50, '1 capsule every 8 hours for 7 days', 'Per Cap',  'BN-2606', 10, '2027-07-31', now() - interval '9 minutes'),
    (v_botica3, v_med_para, 'STK-1006',120, 2.50,  '1 tablet every 4–6 hours as needed', 'Per Tab/Cap', 'BN-2607', 30, '2028-01-31', now() - interval '5 minutes');
  select id into v_inv_amlo from store_inventory where stock_code = 'STK-1001';
  select id into v_inv_losa from store_inventory where stock_code = 'STK-1004';
  select id into v_inv_meto from store_inventory where stock_code = 'STK-1003';

  -- ── orders: awaiting review, open queue, active run ─────────────────
  insert into orders_reservations
    (order_number, user_id, pharmacy_id, inventory_id, quantity, senior_discount, total_price,
     status, delivery_step, pickup_pin, patient_name, caregiver_name, contact_phone, dropoff_address, payment_note, created_at)
  values
    ('#MDS-4082', v_customer, v_botica1, v_inv_meto, 30, true, 132.00,
     'pending_verification', 1, '4819',
     'Lourdes Santos', 'Maria Santos', '09170000000', 'Purok 4, Valencia City', 'Cash on delivery', now() - interval '4 minutes'),
    ('#MDS-4084', v_customer, v_botica2, v_inv_amox, 21, false, 262.50,
     'verified', 1, '3391',
     'Lourdes Santos', null, '09170000000', 'Purok 4, Valencia City', 'Cash on delivery', now() - interval '20 minutes'),
    ('#MDS-4085', v_customer, v_botica3, v_inv_losa, 30, false, 225.00,
     'dispatched', 2, '7204',
     'Tatay Mateo Reyes', null, '09171234567', 'Dologon Poblacion, Maramag', 'Pay at pharmacy', now() - interval '30 minutes');

  update orders_reservations set driver_id = v_driver where order_number = '#MDS-4085';

  -- ── open stock pings for the pharmacist's queue ─────────────────────
  insert into stock_pings (inventory_id, user_id, status, created_at) values
    (v_inv_losa, v_customer, 'pending', now() - interval '1 minute'),
    (v_inv_amlo, v_customer, 'pending', now() - interval '3 minutes');

  -- ── reminders ───────────────────────────────────────────────────────
  insert into medication_schedules (user_id, medicine_name, dosage, interval_hours, start_time, verified_by, status, taken_at) values
    (v_customer, 'Amlodipine 5mg', '1 tablet daily', 24, now(), 'Verified by RPh. Elena Cruz · Botica San Jose', 'pending', null),
    (v_customer, 'Metformin 500mg', '1 tablet after dinner', 24, now(), 'Verified by RPh. Elena Cruz · Botica San Jose', 'taken', now() - interval '30 minutes');

  -- ── chat: pre-screening thread on the pending order ─────────────────
  insert into chat_messages (order_id, sender_id, channel, message, sent_at)
  select o.id, u.id, 'pharmacist_to_customer',
         'Good evening! Your reseta for Metformin 500mg is clear. Senior 20% applied — total is ₱132.00.',
         now() - interval '3 minutes'
    from orders_reservations o, users u
   where o.order_number = '#MDS-4082' and u.email = 'pharmacist@medisina.dev';
end $$;

commit;
