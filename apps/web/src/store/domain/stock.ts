import type { MedisinaState, StockItem, StockPing } from '../types';

/** Stock & ping domain — pure `(state, payload) => state` transitions. */

function generateNextStockCode(items: StockItem[]): string {
  const max = items.reduce((acc, item) => {
    const match = /^STK-(\d+)$/.exec(item.stockCode);
    const num = match ? Number(match[1]) : 0;
    return num > acc ? num : acc;
  }, 1000);
  return `STK-${max + 1}`;
}

export function pingBotica(state: MedisinaState, stockItemId: string): MedisinaState {
  const target = state.stockItems.find((s) => s.id === stockItemId);
  if (!target) return state;

  const newPing: StockPing = {
    id: `ping-${Date.now()}`,
    customerId: 'CUST-1001',
    customerName: 'Nanay Lourdes Santos',
    boticaId: target.boticaId,
    stockItemId: target.id,
    medLabel: `${target.medName} (30 tabs)`,
    patientLocation: `${target.boticaName.split('—')[0].trim()} · Patient request`,
    timeAgo: 'Just now',
    createdAt: Date.now(),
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
  photoUrl?: string;
  genericName?: string;
  brandName?: string;
  dosageForm?: string;
  packagingUnit?: string;
  rxRequired?: boolean;
  expiryDate?: string;
  batchNumber?: string;
  reorderThreshold?: number;
}

export function publishStock(state: MedisinaState, input: PublishStockInput): MedisinaState {
  const normalized = input.medName.trim();
  const firstWord = normalized.split(' ')[0]!.toLowerCase();
  const threshold = input.reorderThreshold ?? 15;

  const existingIdx = state.stockItems.findIndex(
    (s) => s.boticaId === 'botica-san-jose' && s.medName.toLowerCase().includes(firstWord)
  );

  let updatedStock: StockItem[];
  if (existingIdx >= 0) {
    updatedStock = state.stockItems.map((s, idx) =>
      idx === existingIdx
        ? {
            ...s,
            stockCode: s.stockCode,
            medName: normalized.includes('Generic') ? normalized : `${normalized} (Generic)`,
            stockCount: input.stockCount,
            basePrice: input.unitPrice,
            dosageNote: input.dosage,
            rxRequired: input.rxRequired ?? s.rxRequired,
            status: input.stockCount > threshold ? ('confirmed' as const) : ('low' as const),
            statusLabel: 'Confirmed just now',
            photoUrl: input.photoUrl ?? s.photoUrl,
            genericName: input.genericName ?? s.genericName,
            brandName: input.brandName ?? s.brandName,
            dosageForm: input.dosageForm ?? s.dosageForm,
            packagingUnit: input.packagingUnit ?? s.packagingUnit,
            expiryDate: input.expiryDate ?? s.expiryDate,
            batchNumber: input.batchNumber ?? s.batchNumber,
            reorderThreshold: threshold,
          }
        : s
    );
  } else {
    const newItem: StockItem = {
      id: `stk-${Date.now()}`,
      stockCode: generateNextStockCode(state.stockItems),
      boticaId: 'botica-san-jose',
      boticaName: 'Botica San Jose — Maramag',
      distanceLabel: '0.6 km · Until 8:00 PM',
      hoursLabel: 'Until 8:00 PM',
      medName: `${normalized} (Generic)`,
      dosageNote: input.dosage,
      stockCount: input.stockCount,
      basePrice: input.unitPrice,
      rxRequired: input.rxRequired ?? true,
      status: input.stockCount > threshold ? 'confirmed' : 'low',
      statusLabel: 'Confirmed just now',
      photoUrl: input.photoUrl,
      genericName: input.genericName ?? normalized,
      brandName: input.brandName,
      dosageForm: input.dosageForm ?? 'Tablet',
      packagingUnit: input.packagingUnit ?? 'Per Tab/Cap',
      expiryDate: input.expiryDate,
      batchNumber: input.batchNumber,
      reorderThreshold: threshold,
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

export function updateStockCount(
  state: MedisinaState,
  stockId: string,
  delta: number
): MedisinaState {
  return {
    ...state,
    stockItems: state.stockItems.map((s) => {
      if (s.id !== stockId) return s;
      const nextCount = Math.max(0, s.stockCount + delta);
      const threshold = s.reorderThreshold ?? 15;
      return {
        ...s,
        stockCount: nextCount,
        status: nextCount > threshold ? ('confirmed' as const) : ('low' as const),
        statusLabel: 'Updated just now',
      };
    }),
  };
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
