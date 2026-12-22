import { z } from 'zod';

/**
 * Shared contract for Medisina — the single source of truth for every shape
 * that crosses the client ⇄ API boundary. Both `apps/web` and `apps/api`
 * import from here so a change surfaces as a TypeScript error at every call
 * site instead of a runtime surprise.
 *
 * Mirrors the 8 core tables defined in `Medisina concept note.md` §7.3.
 */

/* ── Enums ─────────────────────────────────────────────────────────── */

export const UserRole = z.enum(['customer', 'pharmacist', 'driver', 'admin']);
export type UserRole = z.infer<typeof UserRole>;

export const OrderStatus = z.enum([
  'draft',
  'pending_verification',
  'verified',
  'dispatched',
  'delivered',
  'cancelled',
]);
export type OrderStatus = z.infer<typeof OrderStatus>;

export const DeliveryStep = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export type DeliveryStep = z.infer<typeof DeliveryStep>;

export const ChatChannel = z.enum(['pharmacist_to_customer', 'driver_to_customer']);
export type ChatChannel = z.infer<typeof ChatChannel>;

export const StockStatus = z.enum(['confirmed', 'low', 'out']);
export type StockStatus = z.infer<typeof StockStatus>;

export const PingStatus = z.enum(['pending', 'confirmed', 'passed']);
export type PingStatus = z.infer<typeof PingStatus>;

export const ReminderStatus = z.enum(['pending', 'taken', 'snoozed']);
export type ReminderStatus = z.infer<typeof ReminderStatus>;

/* ── Domain records (DB rows) ──────────────────────────────────────── */

export const User = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  email: z.string().email(),
  role: UserRole,
  created_at: z.string().datetime(),
});
export type User = z.infer<typeof User>;

export const Pharmacy = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  address: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  fda_lto_number: z.string().min(1),
  pharmacist_prc_id: z.string().min(1),
  is_verified: z.boolean(),
  sms_fallback_active: z.boolean(),
});
export type Pharmacy = z.infer<typeof Pharmacy>;

export const Medicine = z.object({
  id: z.string().uuid(),
  generic_name: z.string().min(1),
  brand_name: z.string().nullable(),
  dosage_strength: z.string().min(1).nullable(),
  form: z.string().min(1).nullable(),
  is_rx_required: z.boolean(),
});
export type Medicine = z.infer<typeof Medicine>;

export const StoreInventory = z.object({
  id: z.string().uuid(),
  pharmacy_id: z.string().uuid(),
  medicine_id: z.string().uuid(),
  photo_url: z.string().url().nullable(),
  stock_count: z.number().int().nonnegative(),
  unit_price: z.number().nonnegative(),
  recommended_dosage: z.string().nullable(),
  expires_at: z.string().datetime().nullable(),
  confirmed_at: z.string().datetime(),
});
export type StoreInventory = z.infer<typeof StoreInventory>;

export const Order = z.object({
  id: z.string().uuid(),
  order_number: z.string().min(1),
  user_id: z.string().uuid(),
  pharmacy_id: z.string().uuid(),
  driver_id: z.string().uuid().nullable(),
  inventory_id: z.string().uuid().nullable(),
  quantity: z.number().int().positive(),
  senior_discount: z.boolean(),
  reject_reason: z.string().nullable(),
  rx_image_url: z.string().url().nullable(),
  status: OrderStatus,
  delivery_step: DeliveryStep,
  pickup_pin: z.string().length(4),
  total_price: z.number().nonnegative(),
  created_at: z.string().datetime(),
});
export type Order = z.infer<typeof Order>;

export const ChatMessage = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  sender_id: z.string().uuid(),
  channel: ChatChannel,
  message: z.string().min(1),
  sent_at: z.string().datetime(),
});
export type ChatMessage = z.infer<typeof ChatMessage>;

export const MedicationSchedule = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  medicine_name: z.string().min(1),
  dosage: z.string().min(1),
  interval_hours: z.number().positive(),
  start_time: z.string().datetime(),
  end_date: z.string().datetime().nullable(),
  is_active: z.boolean(),
  verified_by: z.string().nullable(),
  status: ReminderStatus,
  snoozed_until: z.string().datetime().nullable(),
});
export type MedicationSchedule = z.infer<typeof MedicationSchedule>;

export const AuditLog = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  action: z.string().min(1),
  record_id: z.string().min(1),
  timestamp: z.string().datetime(),
});
export type AuditLog = z.infer<typeof AuditLog>;

/* ── API request payloads ──────────────────────────────────────────── */

/** POST /pings — patient asks a botica to confirm live stock. */
export const PingRequest = z.object({
  inventory_id: z.string().uuid(),
});
export type PingRequest = z.infer<typeof PingRequest>;

/** POST /stock — pharmacist Picture-to-Stock publish (target <15s). */
export const PublishStockRequest = z.object({
  pharmacy_id: z.string().uuid(),
  med_name: z.string().min(1),
  stock_count: z.number().int().nonnegative(),
  unit_price: z.number().nonnegative(),
  dosage: z.string().min(1),
  photo_url: z.string().url().optional(),
  attach_to_reminders: z.boolean(),
});
export type PublishStockRequest = z.infer<typeof PublishStockRequest>;

/** POST /orders — customer pre-order with reseta upload reference. */
export const CreateOrderRequest = z.object({
  inventory_id: z.string().uuid(),
  pharmacy_id: z.string().uuid(),
  quantity: z.number().int().positive(),
  rx_image_url: z.string().url().optional(),
  senior_discount: z.boolean(),
});
export type CreateOrderRequest = z.infer<typeof CreateOrderRequest>;

/** POST /orders/:id/verify — pharmacist reseta verification. */
export const VerifyOrderRequest = z
  .object({
    verified: z.boolean(),
    reason: z.string().trim().min(1).max(200).optional(),
  })
  .refine((v) => v.verified || !!v.reason, {
    message: 'A reason is required when rejecting a reseta',
    path: ['reason'],
  });
export type VerifyOrderRequest = z.infer<typeof VerifyOrderRequest>;

/** POST /messages — send a chat message on an order's channel. */
export const SendMessageRequest = z.object({
  order_id: z.string().uuid(),
  channel: ChatChannel,
  message: z.string().trim().min(1).max(1000),
});
export type SendMessageRequest = z.infer<typeof SendMessageRequest>;

/** POST /reminders/:id/toggle — Taken / Snooze. */
export const ReminderActionRequest = z.object({
  action: z.enum(['taken', 'snoozed']),
  snooze_minutes: z.number().int().min(1).max(120).optional(), // snoozed only; default 10
});
export type ReminderActionRequest = z.infer<typeof ReminderActionRequest>;

/** GET /messages?order_id=&channel= — read one order's thread. */
export const ListMessagesQuery = z.object({
  order_id: z.string().uuid(),
  channel: ChatChannel,
});
export type ListMessagesQuery = z.infer<typeof ListMessagesQuery>;

/** PATCH /stock/:id — pharmacist adjusts shelf count / price / dosage. */
export const UpdateStockRequest = z
  .object({
    stock_count: z.number().int().nonnegative().optional(),
    unit_price: z.number().nonnegative().optional(),
    recommended_dosage: z.string().min(1).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });
export type UpdateStockRequest = z.infer<typeof UpdateStockRequest>;

/** POST /pings/:id/respond — pharmacist answers a stock ping. */
export const RespondPingRequest = z.object({
  status: z.enum(['confirmed', 'passed']),
});
export type RespondPingRequest = z.infer<typeof RespondPingRequest>;

/** POST /orders/:id/step — driver advances delivery. `pin` is required for step 3. */
export const AdvanceDeliveryRequest = z.object({
  step: z.union([z.literal(3), z.literal(4)]),
  pin: z.string().regex(/^\d{4}$/).optional(),
});
export type AdvanceDeliveryRequest = z.infer<typeof AdvanceDeliveryRequest>;

/** POST /reminders — customer self-service, or a pharmacist attaching one (P3). */
export const CreateReminderRequest = z.object({
  user_id: z.string().uuid().optional(), // pharmacist only: the patient
  medicine_name: z.string().min(1),
  dosage: z.string().min(1),
  interval_hours: z.number().positive(),
  start_time: z.string().datetime().optional(),
  end_date: z.string().datetime().nullable().optional(),
});
export type CreateReminderRequest = z.infer<typeof CreateReminderRequest>;

/** PATCH /pharmacies/me — pharmacist toggles low-signal SMS fallback. */
export const UpdatePharmacyRequest = z.object({
  sms_fallback_active: z.boolean(),
});
export type UpdatePharmacyRequest = z.infer<typeof UpdatePharmacyRequest>;

/* ── API envelopes ─────────────────────────────────────────────────── */

export const ApiError = z.object({
  error: z.string(),
  code: z.string(),
});
export type ApiError = z.infer<typeof ApiError>;
