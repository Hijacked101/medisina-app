import { StockItem } from '../../store/medisinaStore';
import { TRENDING_PNDF_MEDICINES } from './constants';
import { TrendingMedicine } from './types';

/** Returns rank 1..10 when a stock item matches a Tier 1–2 PNDF fast-mover, else null. */
export function getFastMoverRank(item: StockItem): number | null {
  const haystack = `${item.medName} ${item.genericName ?? ''}`.toLowerCase();
  const match = TRENDING_PNDF_MEDICINES.find((m) => {
    const keyword = m.genericName.split(/[\s/]+/)[0].toLowerCase();
    return haystack.includes(keyword);
  });
  return match && match.rank <= 10 ? match.rank : null;
}

/** Finds the live botica stock record matching a PNDF trending medicine. */
export function findMatchingBoticaStock(
  medicine: TrendingMedicine,
  boticaStock: StockItem[]
): StockItem | undefined {
  const firstWord = medicine.genericName.split(/[\s/]+/)[0].toLowerCase();
  return boticaStock.find(
    (s) =>
      s.medName.toLowerCase().includes(firstWord) ||
      (s.genericName ?? '').toLowerCase().includes(firstWord)
  );
}

/** Predicts the STK-XXXX code assigned when publishing a stock item. */
export function predictAssignedStockCode(
  stockItems: StockItem[],
  medName: string,
  boticaId: string
): string {
  const existingItem = stockItems.find(
    (s) => s.boticaId === boticaId && s.medName.toLowerCase() === medName.trim().toLowerCase()
  );
  if (existingItem?.stockCode) return existingItem.stockCode;

  const maxNum = stockItems.reduce((max, s) => {
    const match = /^STK-(\d+)$/.exec(s.stockCode);
    return match ? Math.max(max, Number.parseInt(match[1], 10)) : max;
  }, 1000);
  return `STK-${maxNum + 1}`;
}

/** Returns an ISO YYYY-MM-DD date 1 year ahead as a default FEFO expiry date. */
export function getDefaultExpiryDate(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split('T')[0];
}
