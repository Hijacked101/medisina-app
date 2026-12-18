import type { MedisinaState, StockItem, StockPing } from '../types';

/** Stock & ping domain — pure `(state, payload) => state` transitions. */

export function pingBotica(state: MedisinaState, stockItemId: string): MedisinaState {
  const target = state.stockItems.find((s) => s.id === stockItemId);
  if (!target) return state;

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
    ...state,
    stockItems: state.stockItems.map((s) =>
      s.id === stockItemId ? { ...s, pingSent: true } : s
    ),
    pings: [newPing, ...state.pings],
  };
}

export interface PublishStockInput {
  medName: string;
  stockCount: number;
  unitPrice: number;
  dosage: string;
  attachToReminders: boolean;
}

export function publishStock(state: MedisinaState, input: PublishStockInput): MedisinaState {
  const normalized = input.medName.trim();
  const firstWord = normalized.split(' ')[0]!.toLowerCase();

  const existingIdx = state.stockItems.findIndex(
    (s) => s.boticaId === 'botica-san-jose' && s.medName.toLowerCase().includes(firstWord)
  );

  let updatedStock: StockItem[];
  if (existingIdx >= 0) {
    updatedStock = state.stockItems.map((s, idx) =>
      idx === existingIdx
        ? {
            ...s,
            medName: normalized.includes('Generic') ? normalized : `${normalized} (Generic)`,
            stockCount: input.stockCount,
            basePrice: input.unitPrice,
            dosageNote: input.dosage,
            status: input.stockCount > 10 ? ('confirmed' as const) : ('low' as const),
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
    updatedStock = [newItem, ...state.stockItems];
  }

  let updatedReminders = state.reminders;
  if (input.attachToReminders && input.dosage.trim()) {
    const remIdx = state.reminders.findIndex((r) =>
      r.medName.toLowerCase().includes(firstWord)
    );
    if (remIdx >= 0) {
      updatedReminders = state.reminders.map((r, idx) =>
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
          status: 'pending' as const,
          statusBadge: `${Math.max(1, Math.round(input.stockCount))} doses`,
        },
        ...state.reminders,
      ];
    }
  }

  return { ...state, stockItems: updatedStock, reminders: updatedReminders };
}

export function respondToPing(
  state: MedisinaState,
  pingId: string,
  action: 'confirmed' | 'passed'
): MedisinaState {
  const targetPing = state.pings.find((p) => p.id === pingId);
  let updatedStock = state.stockItems;

  if (action === 'confirmed' && targetPing?.stockItemId) {
    updatedStock = state.stockItems.map((s) =>
      s.id === targetPing.stockItemId
        ? {
            ...s,
            status: 'confirmed' as const,
            statusLabel: 'Confirmed just now',
            stockCount: Math.max(s.stockCount, 12),
            pingSent: false,
          }
        : s
    );
  }

  return {
    ...state,
    avgPingReply: action === 'confirmed' ? '2m 12s' : state.avgPingReply,
    pings: state.pings.map((p) => (p.id === pingId ? { ...p, status: action } : p)),
    stockItems: updatedStock,
  };
}
