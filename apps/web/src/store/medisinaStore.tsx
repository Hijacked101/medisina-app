import React, { createContext, useContext, useEffect, useState } from 'react';

import type { MedisinaContextValue, MedisinaState, StockItem, ResetaOrder } from './types';
import { INITIAL_STATE, STORAGE_KEY } from './seedData';
import * as stockDomain from './domain/stock';
import * as orderDomain from './domain/orders';
import * as reminderDomain from './domain/reminders';
import * as chatDomain from './domain/chat';

// Re-export every public type so existing imports from this module keep working.
export type {
  StockItem,
  StockPing,
  ResetaOrder,
  DriverQueueTicket,
  PillReminder,
  ChatMessage,
  MedisinaState,
  MedisinaContextValue,
} from './types';

const MedisinaContext = createContext<MedisinaContextValue | null>(null);

/**
 * Demo-state provider. Persists to localStorage and exposes the stable
 * `useMedisina()` surface. Each action delegates to a pure domain function in
 * `./domain/*`. To move a vertical to the live API, swap the setState body for
 * an API call here — components do not change (see docs/architecture.md §4).
 */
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

  const value: MedisinaContextValue = {
    ...state,

    setSeniorDiscount: (val) => setState((prev) => ({ ...prev, seniorDiscount: val })),
    setSearchQuery: (q) => setState((prev) => ({ ...prev, searchQuery: q })),

    pingBotica: (stockItemId) =>
      setState((prev) => stockDomain.pingBotica(prev, stockItemId)),

    createPreorder: (stockItem: StockItem, quantity: number): ResetaOrder => {
      const { state: next, order } = orderDomain.createPreorder(state, stockItem, quantity);
      setState(next);
      return order;
    },

    publishStock: (input) => setState((prev) => stockDomain.publishStock(prev, input)),

    updateStockCount: (stockId, delta) =>
      setState((prev) => stockDomain.updateStockCount(prev, stockId, delta)),

    respondToPing: (pingId, action) =>
      setState((prev) => stockDomain.respondToPing(prev, pingId, action)),

    verifyResetaOrder: (orderId) =>
      setState((prev) => orderDomain.verifyResetaOrder(prev, orderId)),

    rejectResetaOrder: (orderId, reason) =>
      setState((prev) => orderDomain.rejectResetaOrder(prev, orderId, reason)),

    advanceDeliveryStep: () => setState((prev) => orderDomain.advanceDeliveryStep(prev)),

    confirmDelivery: (orderId, pin) => {
      const { state: next, ok } = orderDomain.confirmDelivery(state, orderId, pin);
      setState(next);
      return ok;
    },

    acceptQueueTicket: (ticketId) =>
      setState((prev) => orderDomain.acceptQueueTicket(prev, ticketId)),

    declineQueueTicket: (ticketId) =>
      setState((prev) => orderDomain.declineQueueTicket(prev, ticketId)),

    activateQueueTicket: (ticketId) =>
      setState((prev) => orderDomain.activateQueueTicket(prev, ticketId)),

    markReminderTaken: (reminderId) =>
      setState((prev) => reminderDomain.markReminderTaken(prev, reminderId)),

    snoozeReminder: (reminderId) =>
      setState((prev) => reminderDomain.snoozeReminder(prev, reminderId)),

    sendPharmaMessage: (sender, text) =>
      setState((prev) => chatDomain.sendPharmaMessage(prev, sender, text)),

    sendCustomerMessage: (customerId, sender, text) =>
      setState((prev) => chatDomain.sendCustomerMessage(prev, customerId, sender, text)),

    sendDriverMessage: (sender, text) =>
      setState((prev) => chatDomain.sendDriverMessage(prev, sender, text)),

    resetDemoState: () => {
      localStorage.removeItem(STORAGE_KEY);
      setState(INITIAL_STATE);
    },
  };

  return <MedisinaContext.Provider value={value}>{children}</MedisinaContext.Provider>;
};

export function useMedisina() {
  const ctx = useContext(MedisinaContext);
  if (!ctx) {
    throw new Error('useMedisina must be used within a MedisinaProvider');
  }
  return ctx;
}
