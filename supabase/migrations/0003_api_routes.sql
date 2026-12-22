-- 0003: columns the remaining API routes need. Apply after 0001 + 0002.
-- Additive only: nothing here drops or rewrites data.

-- ── users → pharmacy link ─────────────────────────────────────────────
-- Which botica a pharmacist works at (null for customers/drivers/admin).
alter table users
  add column pharmacy_id uuid references pharmacies(id) on delete set null;
create index users_pharmacy_idx on users (pharmacy_id) where pharmacy_id is not null;

-- ── pharmacies ────────────────────────────────────────────────────────
-- GET /stock and the shared Pharmacy schema read lat/lng, but 0001 only has
-- `location geography`. Derive them so there is a single source of truth.
-- (If your Postgres rejects the generated expressions, replace them with a
-- view or plain double precision columns.)
alter table pharmacies
  add column lat double precision generated always as (st_y(location::geometry)) stored,
  add column lng double precision generated always as (st_x(location::geometry)) stored,
  add column sms_fallback_active boolean not null default false;

-- ── stock_pings ───────────────────────────────────────────────────────
-- Who asked. Nullable only so rows from before this migration survive.
alter table stock_pings
  add column user_id uuid references users(id) on delete cascade;
create index stock_pings_inventory_status_idx on stock_pings (inventory_id, status);
create index stock_pings_user_idx on stock_pings (user_id);
create policy "own pings" on stock_pings for select using (auth.uid() = user_id);

-- ── orders_reservations ───────────────────────────────────────────────
-- What was ordered (priced server-side), why a reseta was rejected, and
-- server-side PIN lockout state (5 misses -> 30 s lock, matching the client).
alter table orders_reservations
  add column inventory_id uuid references store_inventory(id) on delete set null,
  add column quantity int not null default 1 check (quantity > 0),
  add column senior_discount boolean not null default false,
  add column reject_reason text,
  add column pin_attempts int not null default 0,
  add column pin_locked_until timestamptz;
create index orders_pharmacy_status_idx on orders_reservations (pharmacy_id, status);
create index orders_user_idx on orders_reservations (user_id);
create index orders_driver_idx on orders_reservations (driver_id) where driver_id is not null;

-- ── chat_messages ─────────────────────────────────────────────────────
create index chat_order_channel_sent_idx on chat_messages (order_id, channel, sent_at);

-- ── medication_schedules ──────────────────────────────────────────────
-- Taken / Snooze state for the reminder cards.
alter table medication_schedules
  add column status reminder_status not null default 'pending',
  add column snoozed_until timestamptz;
