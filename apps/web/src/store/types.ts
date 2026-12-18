/**
 * Store types — the shapes of all demo state and the context contract.
 * Split from medisinaStore.tsx for readability. Re-exported by
 * medisinaStore.tsx so existing `import { StockItem } from '.../medisinaStore'`
 * keeps working.
 */

export interface StockItem {
  id: string;
  boticaId: string;
  boticaName: string;
  distanceLabel: string;
  hoursLabel: string;
  medName: string;
  dosageNote: string;
  stockCount: number;
  basePrice: number;
  rxRequired: boolean;
  status: 'confirmed' | 'low';
  statusLabel: string;
  pingSent?: boolean;
}

export interface StockPing {
  id: string;
  boticaId?: string;
  stockItemId?: string;
  medLabel: string;
  patientLocation: string;
  timeAgo: string;
  status: 'pending' | 'confirmed' | 'passed';
}

export interface ResetaOrder {
  id: string;
  orderNumber: string;
  boticaName: string;
  boticaAddress: string;
  medSummary: string;
  shortMed: string;
  pickupPin: string;
  patientName: string;
  caregiverName: string;
  dropoffAddress: string;
  totalPrice: number;
  seniorDiscountApplied: boolean;
  paymentNote: string;
  doctorInfo: string;
  rxStatus: 'needs_verification' | 'verified';
  deliveryStep: 1 | 2 | 3 | 4;
}

export interface DriverQueueTicket {
  id: string;
  orderNumber: string;
  routeLabel: string;
  medSummary: string;
  patientName: string;
  pickupPin: string;
  totalPrice: number;
  accepted: boolean;
}

export interface PillReminder {
  id: string;
  medName: string;
  schedule: string;
  daysLeftLabel: string;
  verifiedBy: string;
  status: 'pending' | 'taken' | 'snoozed';
  statusBadge: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'pharmacist' | 'driver';
  text: string;
  timestamp: string;
}

export interface MedisinaState {
  seniorDiscount: boolean;
  searchQuery: string;
  stockItems: StockItem[];
  pings: StockPing[];
  resetaOrders: ResetaOrder[];
  activeOrderId: string;
  driverQueue: DriverQueueTicket[];
  reminders: PillReminder[];
  pharmaMessages: ChatMessage[];
  driverMessages: ChatMessage[];
  avgPingReply: string;
}

export interface MedisinaContextValue extends MedisinaState {
  setSeniorDiscount: (val: boolean) => void;
  setSearchQuery: (q: string) => void;
  pingBotica: (stockItemId: string) => void;
  createPreorder: (stockItem: StockItem, quantity: number) => ResetaOrder;
  publishStock: (input: {
    medName: string;
    stockCount: number;
    unitPrice: number;
    dosage: string;
    attachToReminders: boolean;
  }) => void;
  respondToPing: (pingId: string, action: 'confirmed' | 'passed') => void;
  verifyResetaOrder: (orderId: string) => void;
  advanceDeliveryStep: () => void;
  acceptQueueTicket: (ticketId: string) => void;
  activateQueueTicket: (ticketId: string) => void;
  markReminderTaken: (reminderId: string) => void;
  snoozeReminder: (reminderId: string) => void;
  sendPharmaMessage: (sender: 'customer' | 'pharmacist', text: string) => void;
  sendDriverMessage: (sender: 'customer' | 'driver', text: string) => void;
  resetDemoState: () => void;
}
