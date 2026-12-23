import type { MedisinaState } from '../types';
import { formatNowTime } from '../seedData';

/** Chat domain — pure `(state, payload) => state` transitions. */

export function sendPharmaMessage(
  state: MedisinaState,
  sender: 'customer' | 'pharmacist',
  text: string
): MedisinaState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  const newMessage = {
    id: `pm-${Date.now()}`,
    sender,
    text: trimmed,
    timestamp: formatNowTime(),
  };
  const existingCustomerChat = state.customerChats['CUST-1001'] ?? [];
  return {
    ...state,
    pharmaMessages: [...state.pharmaMessages, newMessage],
    customerChats: {
      ...state.customerChats,
      'CUST-1001': [...existingCustomerChat, newMessage],
    },
  };
}

export function sendCustomerMessage(
  state: MedisinaState,
  customerId: string,
  sender: 'customer' | 'pharmacist',
  text: string
): MedisinaState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  const newMessage = {
    id: `cm-${Date.now()}`,
    sender,
    text: trimmed,
    timestamp: formatNowTime(),
  };
  const existingCustomerChat = state.customerChats[customerId] ?? [];
  return {
    ...state,
    customerChats: {
      ...state.customerChats,
      [customerId]: [...existingCustomerChat, newMessage],
    },
    pharmaMessages:
      customerId === 'CUST-1001'
        ? [...state.pharmaMessages, newMessage]
        : state.pharmaMessages,
  };
}

export function sendDriverMessage(
  state: MedisinaState,
  sender: 'customer' | 'driver',
  text: string,
  orderId?: string,
  customerId?: string
): MedisinaState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  return {
    ...state,
    driverMessages: [
      ...state.driverMessages,
      {
        id: `dm-${Date.now()}`,
        sender,
        text: trimmed,
        timestamp: formatNowTime(),
        orderId,
        customerId,
      },
    ],
  };
}
