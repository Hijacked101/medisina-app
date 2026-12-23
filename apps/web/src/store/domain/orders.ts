import { formatNowTime } from '../seedData';
import type {
  CheckoutDetails,
  DriverQueueTicket,
  MedisinaState,
  ResetaOrder,
  StockItem,
} from '../types';

/** Order / delivery domain — pure `(state, payload) => state` transitions. */

/**
 * Builds a new pre-order and returns both the created order (for the caller to
 * show/track) and the next state. Reads discount and existing order numbers
 * from the passed state, matching the original render-time behaviour.
 */
export function createPreorder(
  state: MedisinaState,
  stockItem: StockItem,
  quantity: number,
  details: CheckoutDetails = {
    patientName: state.customerProfile.name,
    caregiverName: state.customerProfile.caregiverName,
    phone: state.customerProfile.phone,
    dropoffAddress: state.customerProfile.address,
    paymentNote: 'Cash on delivery',
  }
): { state: MedisinaState; order: ResetaOrder } {
  const unitPrice = state.seniorDiscount ? stockItem.basePrice * 0.8 : stockItem.basePrice;
  const total = Number((unitPrice * quantity).toFixed(2));
  let nextNum = 4083 + state.resetaOrders.length;
  while (
    state.resetaOrders.some((order) => order.orderNumber === `#MDS-${nextNum}`) ||
    state.driverQueue.some((ticket) => ticket.orderNumber.trim().endsWith(`#MDS-${nextNum}`))
  ) {
    nextNum += 1;
  }
  const pin = String(1000 + ((nextNum * 73) % 9000));
  const cleanMed = stockItem.medName.replace(/\s*\(Generic\)/i, '').trim();

  const order: ResetaOrder = {
    id: `ord-${nextNum}`,
    customerId: 'CUST-1001',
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
    patientName: details.patientName,
    caregiverName: details.caregiverName,
    dropoffAddress: details.dropoffAddress,
    totalPrice: total,
    seniorDiscountApplied: state.seniorDiscount,
    paymentNote: details.paymentNote,
    doctorInfo: 'Dr. R. Bautista (PRC 0051290) · Signed Today',
    rxStatus: 'needs_verification',
    createdAt: Date.now(),
    deliveryStep: 1,
  };

  return {
    state: { ...state, resetaOrders: [order, ...state.resetaOrders] },
    order,
  };
}

export function verifyResetaOrder(state: MedisinaState, orderId: string): MedisinaState {
  const targetOrder = state.resetaOrders.find((o) => o.id === orderId);
  if (!targetOrder || targetOrder.rxStatus !== 'needs_verification') return state;

  const alreadyInQueue = state.driverQueue.some(
    (q) => q.orderNumber.replace(/^Order\s+/, '').trim() === targetOrder.orderNumber
  );
  const isActive =
    state.activeOrderId === targetOrder.id ||
    state.activeOrderIds?.includes(targetOrder.id);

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
          ...state.driverQueue,
        ]
      : state.driverQueue;

  return {
    ...state,
    resetaOrders: state.resetaOrders.map((o) =>
      o.id === orderId ? { ...o, rxStatus: 'verified' } : o
    ),
    driverQueue: newQueue,
  };
}

export function rejectResetaOrder(
  state: MedisinaState,
  orderId: string,
  reason: string
): MedisinaState {
  const targetOrder = state.resetaOrders.find((o) => o.id === orderId);
  if (!targetOrder || targetOrder.rxStatus !== 'needs_verification') return state;

  const flagMessage = {
    id: `pm-flag-${Date.now()}`,
    sender: 'pharmacist' as const,
    text: `Reseta ${targetOrder.orderNumber} flagged: ${reason}. Please reply here or visit counter for assistance.`,
    timestamp: formatNowTime(),
  };

  const existingCustomerChat = state.customerChats[targetOrder.customerId] ?? [];

  return {
    ...state,
    resetaOrders: state.resetaOrders.map((o) =>
      o.id === orderId ? { ...o, rxStatus: 'rejected', rejectionReason: reason } : o
    ),
    driverQueue: state.driverQueue.filter(
      (q) => !q.orderNumber.includes(targetOrder.orderNumber)
    ),
    pharmaMessages: [...state.pharmaMessages, flagMessage],
    customerChats: {
      ...state.customerChats,
      [targetOrder.customerId]: [...existingCustomerChat, flagMessage],
    },
  };
}

export function advanceDeliveryStep(state: MedisinaState, orderId = state.activeOrderId): MedisinaState {
  const activeOrder = state.resetaOrders.find((order) => order.id === orderId);
  if (
    !activeOrder ||
    activeOrder.rxStatus !== 'verified' ||
    activeOrder.deliveryStep < 1 ||
    activeOrder.deliveryStep >= 3
  ) {
    return state;
  }

  return {
    ...state,
    resetaOrders: state.resetaOrders.map((o) =>
      o.id === orderId && o.deliveryStep < 3
        ? { ...o, deliveryStep: (o.deliveryStep + 1) as 1 | 2 | 3 | 4 }
        : o
    ),
  };
}

export function confirmDelivery(
  state: MedisinaState,
  orderId: string,
  pin: string
): { state: MedisinaState; ok: boolean } {
  const order = state.resetaOrders.find((candidate) => candidate.id === orderId);
  if (
    !order ||
    order.rxStatus !== 'verified' ||
    order.deliveryStep !== 3 ||
    !/^\d{4}$/.test(pin.trim()) ||
    pin.trim() !== order.pickupPin
  ) {
    return { state, ok: false };
  }

  const remainingActiveOrderIds = (state.activeOrderIds ?? []).filter((id) => id !== orderId);
  const activeOrderId = remainingActiveOrderIds.includes(state.activeOrderId)
    ? state.activeOrderId
    : remainingActiveOrderIds[0] ?? '';

  return {
    state: {
      ...state,
      activeOrderId,
      activeOrderIds: remainingActiveOrderIds,
      resetaOrders: state.resetaOrders.map((candidate) =>
        candidate.id === orderId ? { ...candidate, deliveryStep: 4 } : candidate
      ),
    },
    ok: true,
  };
}

export function acceptQueueTicket(state: MedisinaState, ticketId: string): MedisinaState {
  if (!state.driverQueue.some((ticket) => ticket.id === ticketId && !ticket.accepted)) {
    return state;
  }

  return {
    ...state,
    driverQueue: state.driverQueue.map((q) =>
      q.id === ticketId ? { ...q, accepted: true } : q
    ),
  };
}

export function declineQueueTicket(state: MedisinaState, ticketId: string): MedisinaState {
  if (!state.driverQueue.some((ticket) => ticket.id === ticketId && !ticket.accepted)) return state;

  return {
    ...state,
    driverQueue: state.driverQueue.filter((ticket) => ticket.id !== ticketId),
  };
}

export function withdrawAcceptedTicket(state: MedisinaState, ticketId: string): MedisinaState {
  const ticket = state.driverQueue.find((candidate) => candidate.id === ticketId);
  if (!ticket?.accepted) return state;

  return {
    ...state,
    driverQueue: state.driverQueue.map((candidate) =>
      candidate.id === ticketId ? { ...candidate, accepted: false } : candidate
    ),
  };
}

export function withdrawActiveRun(state: MedisinaState, orderId: string): MedisinaState {
  const order = state.resetaOrders.find((candidate) => candidate.id === orderId);
  const activeOrderIds = state.activeOrderIds ?? [];
  if (
    !order ||
    order.rxStatus !== 'verified' ||
    order.deliveryStep !== 1 ||
    (!activeOrderIds.includes(orderId) && state.activeOrderId !== orderId)
  ) {
    return state;
  }

  const remainingActiveOrderIds = activeOrderIds.filter((id) => id !== orderId);
  const activeOrderId = remainingActiveOrderIds.includes(state.activeOrderId)
    ? state.activeOrderId
    : remainingActiveOrderIds[0] ?? '';
  const ticket: DriverQueueTicket = {
    id: `q-${order.id}`,
    orderNumber: `Order ${order.orderNumber}`,
    routeLabel: `${order.boticaName} → ${order.dropoffAddress}`,
    medSummary: order.medSummary,
    patientName: order.patientName,
    pickupPin: order.pickupPin,
    totalPrice: order.totalPrice,
    accepted: false,
  };
  const existingTicketIndex = state.driverQueue.findIndex(
    (candidate) => candidate.id === ticket.id
  );
  const driverQueue =
    existingTicketIndex < 0
      ? [ticket, ...state.driverQueue]
      : state.driverQueue.map((candidate) =>
          candidate.id === ticket.id ? ticket : candidate
        );

  return {
    ...state,
    activeOrderId,
    activeOrderIds: remainingActiveOrderIds,
    resetaOrders: state.resetaOrders.map((candidate) =>
      candidate.id === orderId ? { ...candidate, deliveryStep: 1 } : candidate
    ),
    driverQueue,
  };
}

export function activateQueueTicket(state: MedisinaState, ticketId: string): MedisinaState {
  const ticket = state.driverQueue.find((q) => q.id === ticketId);
  if (!ticket || !ticket.accepted) return state;

  const cleanOrderNum = ticket.orderNumber.replace('Order ', '').trim();
  const existingOrder = state.resetaOrders.find((o) => o.orderNumber === cleanOrderNum);
  if (existingOrder && existingOrder.rxStatus !== 'verified') return state;
  const orderId = existingOrder ? existingOrder.id : `ord-${ticket.id}`;

  const updatedOrders = existingOrder
    ? state.resetaOrders.map((o) =>
        o.id === existingOrder.id ? { ...o, deliveryStep: 1 as const } : o
      )
    : [
        {
          id: orderId,
          customerId: 'CUST-1001',
          orderNumber: cleanOrderNum,
          boticaName: ticket.routeLabel.split('→')[0]!.trim(),
          boticaAddress: 'Sayre Hwy Corridor',
          medSummary: ticket.medSummary,
          shortMed: ticket.medSummary.split('(')[0]!.trim(),
          pickupPin: ticket.pickupPin,
          patientName: ticket.patientName,
          caregiverName: 'Caregiver Family',
          dropoffAddress: ticket.routeLabel.split('→')[1]?.trim() || 'Dologon · 1.5 km',
          totalPrice: ticket.totalPrice,
          seniorDiscountApplied: false,
          paymentNote: 'COD + Orig Rx',
          doctorInfo: 'Verified RPh Dispatch',
          rxStatus: 'verified' as const,
          createdAt: Date.now(),
          deliveryStep: 1 as const,
        },
        ...state.resetaOrders,
      ];

  const activeOrderIds = [...new Set([...(state.activeOrderIds ?? []), orderId])];
  return {
    ...state,
    activeOrderId: orderId,
    activeOrderIds,
    resetaOrders: updatedOrders,
    driverQueue: state.driverQueue.filter((q) => q.id !== ticketId),
    driverMessages:
      state.driverMessages.some((message) => message.orderId === orderId)
        ? state.driverMessages
        : [
            ...state.driverMessages,
            {
              id: `dm-start-${orderId}`,
              sender: 'driver' as const,
              text: `Pickup accepted for ${cleanOrderNum}. Heading to ${ticket.routeLabel.split('→')[0]?.trim() || 'the botica'} for pickup.`,
              timestamp: formatNowTime(),
              orderId,
              customerId: existingOrder?.customerId ?? 'CUST-1001',
            },
          ],
  };
}
