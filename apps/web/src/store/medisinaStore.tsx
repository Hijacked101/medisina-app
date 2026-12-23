import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

import type { CheckoutDetails, DemoCustomerProfile, MedisinaContextValue, MedisinaState, StockItem, ResetaOrder } from './types';
import { INITIAL_STATE, STORAGE_KEY } from './seedData';
import * as stockDomain from './domain/stock';
import * as orderDomain from './domain/orders';
import * as reminderDomain from './domain/reminders';
import * as chatDomain from './domain/chat';
import { createBroadcastTransport } from './sync/broadcast';
import { createLocalDemoSync } from './sync/sync';
import type { LocalDemoSync } from './sync/types';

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
  DemoCustomerProfile,
  CheckoutDetails,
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
  const syncRef = useRef<LocalDemoSync | null>(null);
  const remoteUpdateRef = useRef(false);

  const updateLocalState = (updater: (current: MedisinaState) => MedisinaState) => {
    remoteUpdateRef.current = false;
    setState(updater);
  };

  useEffect(() => {
    const transport = createBroadcastTransport();
    const sync = createLocalDemoSync({
      transport,
      onRemoteState: (remoteState) => {
        remoteUpdateRef.current = true;
        setState(remoteState);
      },
    });
    syncRef.current = sync;
    const unsubscribe = sync.start();

    return () => {
      unsubscribe();
      transport.close();
      if (syncRef.current === sync) syncRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
    if (remoteUpdateRef.current) {
      remoteUpdateRef.current = false;
      return;
    }
    syncRef.current?.publish(state);
  }, [state]);

  const value: MedisinaContextValue = {
    ...state,

    setSeniorDiscount: (val) => updateLocalState((prev) => ({ ...prev, seniorDiscount: val })),
    setSearchQuery: (q) => updateLocalState((prev) => ({ ...prev, searchQuery: q })),
    updateCustomerProfile: (profile) => updateLocalState((prev) => ({ ...prev, customerProfile: profile })),
    addReminder: ({ medName, schedule }) =>
      updateLocalState((prev) => ({
        ...prev,
        reminders: [
          {
            id: `rem-${Date.now()}`,
            medName: medName.trim(),
            schedule: schedule.trim(),
            daysLeftLabel: 'Schedule saved',
            verifiedBy: 'Schedule entered by you',
            status: 'pending',
            statusBadge: 'Reminder saved locally',
          },
          ...prev.reminders,
        ],
      })),

    pingBotica: (stockItemId) =>
      updateLocalState((prev) => stockDomain.pingBotica(prev, stockItemId)),

    createPreorder: (stockItem: StockItem, quantity: number, details?: CheckoutDetails): ResetaOrder => {
      const { state: next, order } = orderDomain.createPreorder(state, stockItem, quantity, details);
      updateLocalState(() => next);
      return order;
    },

    publishStock: (input) => updateLocalState((prev) => stockDomain.publishStock(prev, input)),

    updateStockCount: (stockId, delta) =>
      updateLocalState((prev) => stockDomain.updateStockCount(prev, stockId, delta)),

    respondToPing: (pingId, action) =>
      updateLocalState((prev) => stockDomain.respondToPing(prev, pingId, action)),

    verifyResetaOrder: (orderId) =>
      updateLocalState((prev) => orderDomain.verifyResetaOrder(prev, orderId)),

    rejectResetaOrder: (orderId, reason) =>
      updateLocalState((prev) => orderDomain.rejectResetaOrder(prev, orderId, reason)),

    advanceDeliveryStep: () =>
      updateLocalState((prev) => orderDomain.advanceDeliveryStep(prev, prev.activeOrderId)),

    confirmDelivery: (orderId, pin) => {
      const { state: next, ok } = orderDomain.confirmDelivery(state, orderId, pin);
      updateLocalState(() => next);
      return ok;
    },

    setActiveOrderId: (orderId) =>
      updateLocalState((prev) =>
        prev.activeOrderIds?.includes(orderId)
          ? { ...prev, activeOrderId: orderId }
          : prev
      ),

    acceptQueueTicket: (ticketId) =>
      updateLocalState((prev) => orderDomain.acceptQueueTicket(prev, ticketId)),

    declineQueueTicket: (ticketId) =>
      updateLocalState((prev) => orderDomain.declineQueueTicket(prev, ticketId)),

    withdrawAcceptedTicket: (ticketId) =>
      updateLocalState((prev) => orderDomain.withdrawAcceptedTicket(prev, ticketId)),

    withdrawActiveRun: (orderId) =>
      updateLocalState((prev) => orderDomain.withdrawActiveRun(prev, orderId)),

    activateQueueTicket: (ticketId) =>
      updateLocalState((prev) => orderDomain.activateQueueTicket(prev, ticketId)),

    markReminderTaken: (reminderId) =>
      updateLocalState((prev) => reminderDomain.markReminderTaken(prev, reminderId)),

    snoozeReminder: (reminderId) =>
      updateLocalState((prev) => reminderDomain.snoozeReminder(prev, reminderId)),

    sendPharmaMessage: (sender, text) =>
      updateLocalState((prev) => chatDomain.sendPharmaMessage(prev, sender, text)),

    sendCustomerMessage: (customerId, sender, text) =>
      updateLocalState((prev) => chatDomain.sendCustomerMessage(prev, customerId, sender, text)),

    sendDriverMessage: (sender, text, orderId, customerId) =>
      updateLocalState((prev) =>
        chatDomain.sendDriverMessage(prev, sender, text, orderId, customerId)
      ),

    resetDemoState: () => {
      localStorage.removeItem(STORAGE_KEY);
      updateLocalState(() => INITIAL_STATE);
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
