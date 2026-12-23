/**
 * Store types — the shapes of all demo state and the context contract.
 * Split from medisinaStore.tsx for readability. Re-exported by
 * medisinaStore.tsx so existing `import { StockItem } from '.../medisinaStore'`
 * keeps working.
 */

export interface StockItem {
  id: string;
  stockCode: string;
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
  photoUrl?: string;
  genericName?: string;
  brandName?: string;
  dosageForm?: string;
  packagingUnit?: string;
  expiryDate?: string;
  batchNumber?: string;
  reorderThreshold?: number;
}

export interface StockPing {
  id: string;
  customerId: string;
  customerName: string;
  boticaId?: string;
  stockItemId?: string;
  medLabel: string;
  patientLocation: string;
  timeAgo: string;
  createdAt: number;
  status: 'pending' | 'confirmed' | 'passed';
}

export interface ResetaOrder {
  id: string;
  customerId: string;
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
  rxStatus: 'needs_verification' | 'verified' | 'rejected';
  rejectionReason?: string;
  rxImageUrl?: string;
  createdAt: number;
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

export interface DemoCustomerProfile {
  name: string;
  caregiverName: string;
  phone: string;
  address: string;
  dateOfBirth?: string;
  barangay?: string;
}

export interface CheckoutDetails {
  patientName: string;
  caregiverName: string;
  phone: string;
  dropoffAddress: string;
  paymentNote: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'pharmacist' | 'driver';
  text: string;
  timestamp: string;
  orderId?: string;
  customerId?: string;
}

export interface MedisinaState {
  seniorDiscount: boolean;
  searchQuery: string;
  stockItems: StockItem[];
  pings: StockPing[];
  resetaOrders: ResetaOrder[];
  activeOrderId: string;
  activeOrderIds: string[];
  driverQueue: DriverQueueTicket[];
  reminders: PillReminder[];
  customerProfile: DemoCustomerProfile;
  pharmaMessages: ChatMessage[];
  driverMessages: ChatMessage[];
  customerChats: Record<string, ChatMessage[]>;
  avgPingReply: string;
}

export interface MedisinaContextValue extends MedisinaState {
  setSeniorDiscount: (val: boolean) => void;
  setSearchQuery: (q: string) => void;
  updateCustomerProfile: (profile: DemoCustomerProfile) => void;
  addReminder: (input: { medName: string; schedule: string }) => void;
  pingBotica: (stockItemId: string) => void;
  createPreorder: (stockItem: StockItem, quantity: number, details?: CheckoutDetails) => ResetaOrder;
  publishStock: (input: {
    medName: string;
    stockCount: number;
    unitPrice: number;
    dosage: string;
    attachToReminders: boolean;
    photoUrl?: string;
    genericName?: string;
    brandName?: string;
    dosageForm?: string;
    packagingUnit?: string;
    rxRequired?: boolean;
    expiryDate?: string;
    batchNumber?: string;
    reorderThreshold?: number;
  }) => void;
  updateStockCount: (stockId: string, delta: number) => void;
  respondToPing: (pingId: string, action: 'confirmed' | 'passed') => void;
  verifyResetaOrder: (orderId: string) => void;
  rejectResetaOrder: (orderId: string, reason: string) => void;
  advanceDeliveryStep: () => void;
  confirmDelivery: (orderId: string, pin: string) => boolean;
  setActiveOrderId: (orderId: string) => void;
  acceptQueueTicket: (ticketId: string) => void;
  declineQueueTicket: (ticketId: string) => void;
  withdrawAcceptedTicket: (ticketId: string) => void;
  withdrawActiveRun: (orderId: string) => void;
  activateQueueTicket: (ticketId: string) => void;
  markReminderTaken: (reminderId: string) => void;
  snoozeReminder: (reminderId: string) => void;
  sendPharmaMessage: (sender: 'customer' | 'pharmacist', text: string) => void;
  sendCustomerMessage: (customerId: string, sender: 'customer' | 'pharmacist', text: string) => void;
  sendDriverMessage: (sender: 'customer' | 'driver', text: string, orderId?: string, customerId?: string) => void;
  resetDemoState: () => void;
}
