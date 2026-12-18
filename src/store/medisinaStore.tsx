import React, { createContext, useContext, useEffect, useState } from 'react';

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

interface MedisinaState {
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

interface MedisinaContextValue extends MedisinaState {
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

const STORAGE_KEY = 'medisina_pwa_state_v1';

const INITIAL_STATE: MedisinaState = {
  seniorDiscount: true,
  searchQuery: 'Amlodipine 5mg',
  avgPingReply: '2m 40s',
  stockItems: [
    {
      id: 'stk-1',
      boticaId: 'botica-san-jose',
      boticaName: 'Botica San Jose — Maramag',
      distanceLabel: '0.6 km · Until 8:00 PM',
      hoursLabel: 'Until 8:00 PM',
      medName: 'Amlodipine 5mg (Generic)',
      dosageNote: '1 tablet once daily at 8:00 PM',
      stockCount: 42,
      basePrice: 6.5,
      rxRequired: true,
      status: 'confirmed',
      statusLabel: 'Confirmed 4m ago',
    },
    {
      id: 'stk-2',
      boticaId: 'sayre-highway-valencia',
      boticaName: 'Sayre Highway Pharmacy — Valencia',
      distanceLabel: '3.4 km · Open until 9:00 PM',
      hoursLabel: 'Open until 9:00 PM',
      medName: 'Amlodipine 5mg (Generic)',
      dosageNote: '1 tablet daily',
      stockCount: 5,
      basePrice: 7.0,
      rxRequired: true,
      status: 'low',
      statusLabel: 'Low · 18m ago',
    },
    {
      id: 'stk-3',
      boticaId: 'botica-san-jose',
      boticaName: 'Botica San Jose — Maramag',
      distanceLabel: '0.6 km · Until 8:00 PM',
      hoursLabel: 'Until 8:00 PM',
      medName: 'Metformin 500mg (Generic)',
      dosageNote: '1 tablet after dinner · 7:30 PM',
      stockCount: 80,
      basePrice: 5.5,
      rxRequired: true,
      status: 'confirmed',
      statusLabel: 'Confirmed 6m ago',
    },
    {
      id: 'stk-4',
      boticaId: 'musuan-botica',
      boticaName: 'Musuan Botica — Dologon',
      distanceLabel: '1.9 km · Open until 8:30 PM',
      hoursLabel: 'Open until 8:30 PM',
      medName: 'Losartan 50mg (Generic)',
      dosageNote: '1 tablet every morning',
      stockCount: 36,
      basePrice: 7.5,
      rxRequired: true,
      status: 'confirmed',
      statusLabel: 'Confirmed 12m ago',
    },
    {
      id: 'stk-5',
      boticaId: 'sayre-highway-valencia',
      boticaName: 'Sayre Highway Pharmacy — Valencia',
      distanceLabel: '3.4 km · Open until 9:00 PM',
      hoursLabel: 'Open until 9:00 PM',
      medName: 'Amoxicillin 500mg (Generic)',
      dosageNote: '1 capsule every 8 hours for 7 days',
      stockCount: 24,
      basePrice: 12.5,
      rxRequired: true,
      status: 'confirmed',
      statusLabel: 'Confirmed 9m ago',
    },
    {
      id: 'stk-6',
      boticaId: 'musuan-botica',
      boticaName: 'Musuan Botica — Dologon',
      distanceLabel: '1.9 km · Open until 8:30 PM',
      hoursLabel: 'Open until 8:30 PM',
      medName: 'Paracetamol 500mg (PNDF Generic)',
      dosageNote: '1 tablet every 4–6 hours as needed',
      stockCount: 120,
      basePrice: 2.5,
      rxRequired: false,
      status: 'confirmed',
      statusLabel: 'Confirmed 5m ago',
    },
  ],
  pings: [
    {
      id: 'ping-1',
      medLabel: 'Losartan 50mg (30 tabs)',
      patientLocation: 'Patient in Maramag Poblacion · 0.8 km',
      timeAgo: '1m ago',
      status: 'pending',
    },
    {
      id: 'ping-2',
      medLabel: 'Amoxicillin 500mg (21 caps)',
      patientLocation: 'Patient near Musuan · 2.3 km',
      timeAgo: '3m ago',
      status: 'pending',
    },
  ],
  resetaOrders: [
    {
      id: 'ord-4082',
      orderNumber: '#MDS-4082',
      boticaName: 'Botica San Jose — Maramag',
      boticaAddress: 'Sayre Hwy, Poblacion',
      medSummary: 'Metformin 500mg (30)',
      shortMed: 'Metformin 500mg',
      pickupPin: '4819',
      patientName: 'Nanay Lourdes Santos',
      caregiverName: 'Caregiver Maria Santos',
      dropoffAddress: 'Purok 4, Valencia City · 2.1 km',
      totalPrice: 148.0,
      seniorDiscountApplied: true,
      paymentNote: 'COD + Orig Rx',
      doctorInfo: 'Dr. R. Bautista (PRC 0051290) · Signed 12/17/2026',
      rxStatus: 'needs_verification',
      deliveryStep: 2,
    },
  ],
  activeOrderId: 'ord-4082',
  driverQueue: [
    {
      id: 'q-4085',
      orderNumber: 'Order #MDS-4085',
      routeLabel: 'Musuan Botica → Dologon · 1.5 km',
      medSummary: 'Losartan 50mg (30)',
      patientName: 'Tatay Mateo Reyes',
      pickupPin: '7204',
      totalPrice: 85.0,
      accepted: false,
    },
    {
      id: 'q-4084',
      orderNumber: 'Order #MDS-4084',
      routeLabel: 'Sayre Highway Pharmacy → Valencia · 2.8 km',
      medSummary: 'Amoxicillin 500mg (21)',
      patientName: 'Aling Rosa Dizon',
      pickupPin: '3391',
      totalPrice: 124.0,
      accepted: false,
    },
  ],
  reminders: [
    {
      id: 'rem-1',
      medName: 'Amlodipine 5mg',
      schedule: '1 tablet · Daily at 8:00 PM',
      daysLeftLabel: '6 days left',
      verifiedBy: 'Verified by RPh. Elena Cruz · Botica San Jose',
      status: 'pending',
      statusBadge: '6 days left',
    },
    {
      id: 'rem-2',
      medName: 'Metformin 500mg',
      schedule: '1 tablet after dinner · 7:30 PM',
      daysLeftLabel: 'Taken 7:34 PM',
      verifiedBy: 'Verified by RPh. Elena Cruz · Botica San Jose',
      status: 'taken',
      statusBadge: 'Taken 7:34 PM',
    },
  ],
  pharmaMessages: [
    {
      id: 'pm-1',
      sender: 'pharmacist',
      text: 'Good evening! Your reseta for Metformin 500mg is clear. Senior 20% applied—total is ₱148.00.',
      timestamp: '7:12 PM',
    },
    {
      id: 'pm-2',
      sender: 'customer',
      text: 'Thank you! Can Nanay take it right after dinner?',
      timestamp: '7:14 PM',
    },
  ],
  driverMessages: [
    {
      id: 'dm-1',
      sender: 'driver',
      text: 'Picked up from Botica San Jose. Passing Sayre Hwy junction now, 4 mins away.',
      timestamp: '7:26 PM',
    },
  ],
};

const MedisinaContext = createContext<MedisinaContextValue | null>(null);

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export const MedisinaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MedisinaState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<MedisinaState>;
        if (parsed && Array.isArray(parsed.stockItems) && Array.isArray(parsed.resetaOrders)) {
          return { ...INITIAL_STATE, ...parsed };
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return INITIAL_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const setSeniorDiscount = (val: boolean) => {
    setState((prev) => ({ ...prev, seniorDiscount: val }));
  };

  const setSearchQuery = (q: string) => {
    setState((prev) => ({ ...prev, searchQuery: q }));
  };

  const pingBotica = (stockItemId: string) => {
    setState((prev) => {
      const target = prev.stockItems.find((s) => s.id === stockItemId);
      if (!target) return prev;
      const newPing: StockPing = {
        id: `ping-${Date.now()}`,
        boticaId: target.boticaId,
        stockItemId: target.id,
        medLabel: `${target.medName} (30 tabs)`,
        patientLocation: `${target.boticaName.split('—')[0].trim()} · Patient request`,
        timeAgo: 'Just now',
        status: 'pending',
      };
      return {
        ...prev,
        stockItems: prev.stockItems.map((s) =>
          s.id === stockItemId ? { ...s, pingSent: true } : s
        ),
        pings: [newPing, ...prev.pings],
      };
    });
  };

  const createPreorder = (stockItem: StockItem, quantity: number): ResetaOrder => {
    const unitPrice = state.seniorDiscount ? stockItem.basePrice * 0.8 : stockItem.basePrice;
    const total = Number((unitPrice * quantity).toFixed(2));
    const nextNum = 4083 + state.resetaOrders.length;
    const pin = String(1000 + ((nextNum * 73) % 9000));
    const cleanMed = stockItem.medName.replace(/\s*\(Generic\)/i, '').trim();

    const newOrder: ResetaOrder = {
      id: `ord-${nextNum}`,
      orderNumber: `#MDS-${nextNum}`,
      boticaName: stockItem.boticaName,
      boticaAddress: stockItem.boticaName.includes('Valencia')
        ? 'Sayre Hwy, Valencia'
        : stockItem.boticaName.includes('Dologon')
        ? 'Sayre Hwy, Dologon'
        : 'Sayre Hwy, Poblacion',
      medSummary: `${cleanMed} (${quantity})`,
      shortMed: cleanMed,
      pickupPin: pin,
      patientName: 'Nanay Lourdes Santos',
      caregiverName: 'Caregiver Maria Santos',
      dropoffAddress: 'Purok 4, Valencia City · 2.1 km',
      totalPrice: total,
      seniorDiscountApplied: state.seniorDiscount,
      paymentNote: 'COD + Orig Rx',
      doctorInfo: 'Dr. R. Bautista (PRC 0051290) · Signed Today',
      rxStatus: 'needs_verification',
      deliveryStep: 1,
    };

    setState((prev) => ({
      ...prev,
      resetaOrders: [newOrder, ...prev.resetaOrders],
    }));

    return newOrder;
  };

  const publishStock = (input: {
    medName: string;
    stockCount: number;
    unitPrice: number;
    dosage: string;
    attachToReminders: boolean;
  }) => {
    setState((prev) => {
      const normalized = input.medName.trim();
      const firstWord = normalized.split(' ')[0].toLowerCase();

      const existingIdx = prev.stockItems.findIndex(
        (s) =>
          s.boticaId === 'botica-san-jose' &&
          s.medName.toLowerCase().includes(firstWord)
      );

      let updatedStock: StockItem[];
      if (existingIdx >= 0) {
        updatedStock = prev.stockItems.map((s, idx) =>
          idx === existingIdx
            ? {
                ...s,
                medName: normalized.includes('Generic')
                  ? normalized
                  : `${normalized} (Generic)`,
                stockCount: input.stockCount,
                basePrice: input.unitPrice,
                dosageNote: input.dosage,
                status: input.stockCount > 10 ? 'confirmed' : 'low',
                statusLabel: 'Confirmed just now',
              }
            : s
        );
      } else {
        const newItem: StockItem = {
          id: `stk-${Date.now()}`,
          boticaId: 'botica-san-jose',
          boticaName: 'Botica San Jose — Maramag',
          distanceLabel: '0.6 km · Until 8:00 PM',
          hoursLabel: 'Until 8:00 PM',
          medName: `${normalized} (Generic)`,
          dosageNote: input.dosage,
          stockCount: input.stockCount,
          basePrice: input.unitPrice,
          rxRequired: true,
          status: input.stockCount > 10 ? 'confirmed' : 'low',
          statusLabel: 'Confirmed just now',
        };
        updatedStock = [newItem, ...prev.stockItems];
      }

      let updatedReminders = prev.reminders;
      if (input.attachToReminders && input.dosage.trim()) {
        const remIdx = prev.reminders.findIndex((r) =>
          r.medName.toLowerCase().includes(firstWord)
        );
        if (remIdx >= 0) {
          updatedReminders = prev.reminders.map((r, idx) =>
            idx === remIdx
              ? {
                  ...r,
                  medName: normalized,
                  schedule: input.dosage,
                  verifiedBy: 'Verified by RPh. Elena Cruz · Botica San Jose',
                }
              : r
          );
        } else {
          updatedReminders = [
            {
              id: `rem-${Date.now()}`,
              medName: normalized,
              schedule: input.dosage,
              daysLeftLabel: `${Math.max(1, Math.round(input.stockCount))} doses`,
              verifiedBy: 'Verified by RPh. Elena Cruz · Botica San Jose',
              status: 'pending',
              statusBadge: `${Math.max(1, Math.round(input.stockCount))} doses`,
            },
            ...prev.reminders,
          ];
        }
      }

      return {
        ...prev,
        stockItems: updatedStock,
        reminders: updatedReminders,
      };
    });
  };

  const respondToPing = (pingId: string, action: 'confirmed' | 'passed') => {
    setState((prev) => {
      const targetPing = prev.pings.find((p) => p.id === pingId);
      let updatedStock = prev.stockItems;
      if (action === 'confirmed' && targetPing?.stockItemId) {
        updatedStock = prev.stockItems.map((s) =>
          s.id === targetPing.stockItemId
            ? {
                ...s,
                status: 'confirmed',
                statusLabel: 'Confirmed just now',
                stockCount: Math.max(s.stockCount, 12),
                pingSent: false,
              }
            : s
        );
      }

      return {
        ...prev,
        avgPingReply: action === 'confirmed' ? '2m 12s' : prev.avgPingReply,
        pings: prev.pings.map((p) => (p.id === pingId ? { ...p, status: action } : p)),
        stockItems: updatedStock,
      };
    });
  };

  const verifyResetaOrder = (orderId: string) => {
    setState((prev) => {
      const targetOrder = prev.resetaOrders.find((o) => o.id === orderId);
      if (!targetOrder || targetOrder.rxStatus === 'verified') return prev;

      const alreadyInQueue = prev.driverQueue.some(
        (q) => q.orderNumber.includes(targetOrder.orderNumber)
      );
      const isActive = prev.activeOrderId === targetOrder.id;

      const newQueue =
        !alreadyInQueue && !isActive
          ? [
              {
                id: `q-${targetOrder.id}`,
                orderNumber: `Order ${targetOrder.orderNumber}`,
                routeLabel: `${targetOrder.boticaName.split('—')[0].trim()} → Valencia · 2.1 km`,
                medSummary: targetOrder.medSummary,
                patientName: targetOrder.patientName,
                pickupPin: targetOrder.pickupPin,
                totalPrice: targetOrder.totalPrice,
                accepted: false,
              },
              ...prev.driverQueue,
            ]
          : prev.driverQueue;

      return {
        ...prev,
        resetaOrders: prev.resetaOrders.map((o) =>
          o.id === orderId ? { ...o, rxStatus: 'verified' } : o
        ),
        driverQueue: newQueue,
      };
    });
  };

  const advanceDeliveryStep = () => {
    setState((prev) => ({
      ...prev,
      resetaOrders: prev.resetaOrders.map((o) =>
        o.id === prev.activeOrderId && o.deliveryStep < 4
          ? { ...o, deliveryStep: (o.deliveryStep + 1) as 1 | 2 | 3 | 4 }
          : o
      ),
    }));
  };

  const acceptQueueTicket = (ticketId: string) => {
    setState((prev) => ({
      ...prev,
      driverQueue: prev.driverQueue.map((q) =>
        q.id === ticketId ? { ...q, accepted: true } : q
      ),
    }));
  };

  const activateQueueTicket = (ticketId: string) => {
    setState((prev) => {
      const ticket = prev.driverQueue.find((q) => q.id === ticketId);
      if (!ticket) return prev;
      const cleanOrderNum = ticket.orderNumber.replace('Order ', '').trim();
      const existingOrder = prev.resetaOrders.find((o) => o.orderNumber === cleanOrderNum);
      const orderId = existingOrder ? existingOrder.id : `ord-${ticket.id}`;

      const updatedOrders = existingOrder
        ? prev.resetaOrders.map((o) =>
            o.id === existingOrder.id ? { ...o, deliveryStep: 2 as const } : o
          )
        : [
            {
              id: orderId,
              orderNumber: cleanOrderNum,
              boticaName: ticket.routeLabel.split('→')[0].trim(),
              boticaAddress: 'Sayre Hwy Corridor',
              medSummary: ticket.medSummary,
              shortMed: ticket.medSummary.split('(')[0].trim(),
              pickupPin: ticket.pickupPin,
              patientName: ticket.patientName,
              caregiverName: 'Caregiver Family',
              dropoffAddress: ticket.routeLabel.split('→')[1]?.trim() || 'Dologon · 1.5 km',
              totalPrice: ticket.totalPrice,
              seniorDiscountApplied: false,
              paymentNote: 'COD + Orig Rx',
              doctorInfo: 'Verified RPh Dispatch',
              rxStatus: 'verified' as const,
              deliveryStep: 2 as const,
            },
            ...prev.resetaOrders,
          ];

      return {
        ...prev,
        activeOrderId: orderId,
        resetaOrders: updatedOrders,
        driverQueue: prev.driverQueue.filter((q) => q.id !== ticketId),
      };
    });
  };

  const markReminderTaken = (reminderId: string) => {
    const nowTime = formatNowTime();
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === reminderId
          ? {
              ...r,
              status: 'taken',
              statusBadge: `Taken ${nowTime}`,
            }
          : r
      ),
    }));
  };

  const snoozeReminder = (reminderId: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === reminderId
          ? {
              ...r,
              status: 'snoozed',
              statusBadge: 'Snoozed 15m',
            }
          : r
      ),
    }));
  };

  const sendPharmaMessage = (sender: 'customer' | 'pharmacist', text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      pharmaMessages: [
        ...prev.pharmaMessages,
        {
          id: `pm-${Date.now()}`,
          sender,
          text: trimmed,
          timestamp: formatNowTime(),
        },
      ],
    }));
  };

  const sendDriverMessage = (sender: 'customer' | 'driver', text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      driverMessages: [
        ...prev.driverMessages,
        {
          id: `dm-${Date.now()}`,
          sender,
          text: trimmed,
          timestamp: formatNowTime(),
        },
      ],
    }));
  };

  const resetDemoState = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
  };

  return (
    <MedisinaContext.Provider
      value={{
        ...state,
        setSeniorDiscount,
        setSearchQuery,
        pingBotica,
        createPreorder,
        publishStock,
        respondToPing,
        verifyResetaOrder,
        advanceDeliveryStep,
        acceptQueueTicket,
        activateQueueTicket,
        markReminderTaken,
        snoozeReminder,
        sendPharmaMessage,
        sendDriverMessage,
        resetDemoState,
      }}
    >
      {children}
    </MedisinaContext.Provider>
  );
};

export function useMedisina() {
  const ctx = useContext(MedisinaContext);
  if (!ctx) {
    throw new Error('useMedisina must be used within a MedisinaProvider');
  }
  return ctx;
}
