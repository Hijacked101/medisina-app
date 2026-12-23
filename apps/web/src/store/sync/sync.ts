import type { MedisinaState } from '../types';
import type { LocalDemoSync, SyncEnvelope, SyncTransport } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasStrings(value: unknown, keys: string[]): value is Record<string, unknown> {
  return isRecord(value) && keys.every((key) => typeof value[key] === 'string');
}

function hasNumber(value: unknown, key: string): value is Record<string, unknown> {
  return isRecord(value) && typeof value[key] === 'number' && Number.isFinite(value[key]);
}

function isArrayOf<Value>(value: unknown, isValue: (entry: unknown) => entry is Value): value is Value[] {
  return Array.isArray(value) && value.every(isValue);
}

function isMessage(value: unknown): value is Record<string, unknown> {
  return (
    hasStrings(value, ['id', 'text', 'timestamp']) &&
    isRecord(value) &&
    ['customer', 'pharmacist', 'driver'].includes(String(value.sender))
  );
}

function isStockItem(value: unknown): value is Record<string, unknown> {
  return (
    hasStrings(value, ['id', 'stockCode', 'boticaId', 'boticaName', 'distanceLabel', 'hoursLabel', 'medName', 'dosageNote', 'statusLabel']) &&
    isRecord(value) &&
    hasNumber(value, 'stockCount') &&
    hasNumber(value, 'basePrice') &&
    typeof value.rxRequired === 'boolean' &&
    ['confirmed', 'low'].includes(String(value.status))
  );
}

function isStockPing(value: unknown): value is Record<string, unknown> {
  return (
    hasStrings(value, ['id', 'customerId', 'customerName', 'medLabel', 'patientLocation', 'timeAgo']) &&
    isRecord(value) &&
    hasNumber(value, 'createdAt') &&
    ['pending', 'confirmed', 'passed'].includes(String(value.status))
  );
}

function isDriverQueueTicket(value: unknown): value is Record<string, unknown> {
  return (
    hasStrings(value, ['id', 'orderNumber', 'routeLabel', 'medSummary', 'patientName', 'pickupPin']) &&
    isRecord(value) &&
    hasNumber(value, 'totalPrice') &&
    typeof value.accepted === 'boolean'
  );
}

function isReminder(value: unknown): value is Record<string, unknown> {
  return (
    hasStrings(value, ['id', 'medName', 'schedule', 'daysLeftLabel', 'verifiedBy', 'statusBadge']) &&
    isRecord(value) &&
    ['pending', 'taken', 'snoozed'].includes(String(value.status))
  );
}

function isOrder(value: unknown): value is Record<string, unknown> {
  return (
    hasStrings(value, [
      'id', 'customerId', 'orderNumber', 'boticaName', 'boticaAddress', 'medSummary',
      'shortMed', 'pickupPin', 'patientName', 'caregiverName', 'dropoffAddress',
      'paymentNote', 'doctorInfo',
    ]) &&
    isRecord(value) &&
    hasNumber(value, 'totalPrice') &&
    hasNumber(value, 'createdAt') &&
    typeof value.seniorDiscountApplied === 'boolean' &&
    ['needs_verification', 'verified', 'rejected'].includes(String(value.rxStatus)) &&
    [1, 2, 3, 4].includes(Number(value.deliveryStep))
  );
}

function isMedisinaState(value: unknown): value is MedisinaState {
  if (!isRecord(value)) return false;
  if (!isArrayOf(value.stockItems, isStockItem)) return false;
  if (!isArrayOf(value.pings, isStockPing)) return false;
  if (!isArrayOf(value.resetaOrders, isOrder)) return false;
  if (!isArrayOf(value.driverQueue, isDriverQueueTicket)) return false;
  if (!isArrayOf(value.reminders, isReminder)) return false;
  if (!isArrayOf(value.pharmaMessages, isMessage) || !isArrayOf(value.driverMessages, isMessage)) return false;
  if (!isRecord(value.customerChats) || !Object.values(value.customerChats).every((messages) => isArrayOf(messages, isMessage))) return false;
  if (!hasStrings(value.customerProfile, ['name', 'caregiverName', 'phone', 'address'])) return false;
  return (
    typeof value.seniorDiscount === 'boolean' &&
    typeof value.searchQuery === 'string' &&
    typeof value.activeOrderId === 'string' &&
    Array.isArray(value.activeOrderIds) &&
    value.activeOrderIds.every((orderId) => typeof orderId === 'string') &&
    typeof value.avgPingReply === 'string'
  );
}

function isEnvelope(value: unknown): value is SyncEnvelope {
  return (
    isRecord(value) &&
    value.version === 1 &&
    typeof value.source === 'string' &&
    value.source.length > 0 &&
    Number.isSafeInteger(value.revision) &&
    Number(value.revision) > 0 &&
    isMedisinaState(value.state)
  );
}

function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createLocalDemoSync(options: {
  transport: SyncTransport;
  onRemoteState: (state: MedisinaState) => void;
}): LocalDemoSync {
  const source = createClientId();
  const lastRevisionBySource = new Map<string, number>();
  let revision = 0;

  return {
    publish(state) {
      revision = Math.max(Date.now(), revision + 1);
      options.transport.post({ version: 1, source, revision, state });
    },
    start() {
      return options.transport.subscribe((value) => {
        if (!isEnvelope(value) || value.source === source) return;
        const previousRevision = lastRevisionBySource.get(value.source) ?? 0;
        if (value.revision <= previousRevision) return;
        lastRevisionBySource.set(value.source, value.revision);
        options.onRemoteState(value.state);
      });
    },
  };
}
