import type { ThreadTarget } from '../../store/medisinaStore';

export type PharmacistTab = 'orders' | 'inventory' | 'sales' | 'profile';

export type OrdersSubTab = 'preorders' | 'requests';

export type SortOrder = 'latest' | 'oldest';

export type PreOrderStatusFilter = 'all' | 'pending' | 'verified' | 'unverified';

export type StockRequestStatusFilter = 'all' | 'pending' | 'confirmed' | 'unconfirmed';

export interface ActiveCustomerChat {
  customerId: string;
  customerName: string;
  contextLabel: string;
  /** The server thread this conversation lives on: an order channel or a stock ping. */
  thread: ThreadTarget;
}

export interface StockPreset {
  name: string;
  count: number;
  price: string;
  dosage: string;
}

export interface TrendingMedicine {
  rank: number;
  tier: 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4';
  tierLabel: string;
  genericName: string;
  strengthForm: string;
  dosageForm: string;
  commonReference: string;
  category: string;
  rxRequired: boolean;
  recommendedSafetyStock: number;
  defaultPrice: string;
  defaultDosage: string;
}
