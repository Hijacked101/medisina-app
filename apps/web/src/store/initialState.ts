import type { MedisinaState } from './types';

/**
 * The app starts empty. Every list fills from the backend on sign-in (see
 * `docs/workflows/add-a-feature.md`); development data comes from
 * `supabase/seed.sql`, never from the client. There is no localStorage
 * persistence and no demo seed — the API is the single store.
 */
export const INITIAL_STATE: MedisinaState = {
  loading: false,
  error: null,
  seniorDiscount: true,
  searchQuery: '',
  stockItems: [],
  pings: [],
  resetaOrders: [],
  driverQueue: [],
  reminders: [],
  customerProfile: {
    name: '',
    caregiverName: '',
    phone: '',
    address: '',
  },
  threads: {},
  activeOrderId: '',
};
