import type { ChatChannel } from '@medisina/shared';
import type { AuthContext } from '../middleware/auth';

/**
 * Ownership rules in one place. The service-role client bypasses RLS, so these
 * checks ARE the access control — every route that touches another user's
 * rows must go through them.
 */

/** Pharmacist of this botica, or admin. */
export function isPharmacyStaff(auth: AuthContext, pharmacyId: string): boolean {
  return auth.role === 'admin' || (auth.role === 'pharmacist' && auth.pharmacyId === pharmacyId);
}

export type OrderRef = { user_id: string; pharmacy_id: string; driver_id: string | null };

/** Who may read/write a chat thread on an order's channel. */
export function canUseThread(auth: AuthContext, order: OrderRef, channel: ChatChannel): boolean {
  switch (auth.role) {
    case 'admin':
      return true;
    case 'customer':
      return order.user_id === auth.userId;
    case 'pharmacist':
      return channel === 'pharmacist_to_customer' && isPharmacyStaff(auth, order.pharmacy_id);
    case 'driver':
      return channel === 'driver_to_customer' && order.driver_id === auth.userId;
    default:
      return false;
  }
}
