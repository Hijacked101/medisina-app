import React, { useMemo, useState } from 'react';
import { StockItem } from '../../../store/medisinaStore';
import { TRENDING_PNDF_MEDICINES } from '../constants';
import { TrendingMedicine } from '../types';
import { findMatchingBoticaStock } from '../utils';

type GuideFilter = 'all' | 'missing' | 'top';

interface DemandGuideModalProps {
  boticaStock: StockItem[];
  onRestockMedicine: (medicine: TrendingMedicine) => void;
  onClose: () => void;
}

/** PNDF Most-to-Least Used (FSN) demand guide cross-referenced against live botica inventory. */
export const DemandGuideModal: React.FC<DemandGuideModalProps> = ({
  boticaStock,
  onRestockMedicine,
  onClose,
}) => {
  const [filter, setFilter] = useState<GuideFilter>('all');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRENDING_PNDF_MEDICINES.map((med) => {
      const matchedStock = findMatchingBoticaStock(med, boticaStock);
      const currentCount = matchedStock?.stockCount ?? 0;
      const stockState: 'ok' | 'low' | 'out' = !matchedStock
        ? 'out'
        : currentCount < med.recommendedSafetyStock
        ? 'low'
        : 'ok';
      return { med, currentCount, stockState };
    }).filter(({ med, stockState }) => {
      if (filter === 'missing' && stockState === 'ok') return false;
      if (filter === 'top' && med.rank > 10) return false;
      if (!q) return true;
      return (
        med.genericName.toLowerCase().includes(q) ||
        med.commonReference.toLowerCase().includes(q) ||
        med.category.toLowerCase().includes(q)
      );
    });
  }, [boticaStock, filter, query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PNDF Demand and Restock Guide"
      onClick={onClose}
      className="fixed inset-0 z-40 bg-on-surface/60 flex items-center justify-center p-page-margin"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md shadow-xl"
      >
        <div className="flex items-start justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
          <div className="min-w-0">
            <h3 className="font-headline text-headline-md text-on-surface">
              Demand &amp; Restock Guide
            </h3>
            <p className="font-body text-label-sm text-on-surface-variant">
              PNDF community pharmacy velocity (Most → Least used)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Demand Guide"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter medicine, brand, or category..."
              aria-label="Filter trending medicines"
              className="w-full min-h-[44px] pl-9 pr-3 rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
            />
          </div>

          <div className="grid grid-cols-3 gap-gutter-xs">
            {[
              { id: 'all' as const, label: 'All (20)' },
              { id: 'missing' as const, label: 'Need Restock' },
              { id: 'top' as const, label: 'Top 10 Fast' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-gutter-sm rounded-DEFAULT font-label text-label-sm transition-colors ${
                  filter === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col gap-gutter-xs pr-gutter-xs">
          {rows.map(({ med, currentCount, stockState }) => (
            <div
              key={med.rank}
              className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-sm flex items-center justify-between gap-gutter-sm"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="px-gutter-xs py-0.5 rounded-sm bg-primary text-on-primary font-mono text-mono-sm">
                    #{med.rank}
                  </span>
                  <span className="px-gutter-xs py-0.5 rounded-sm bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface-variant">
                    {med.tierLabel}
                  </span>
                  <span
                    className={`px-gutter-xs py-0.5 rounded-sm font-label text-label-sm ${
                      stockState === 'ok'
                        ? 'bg-primary text-on-primary'
                        : stockState === 'low'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {stockState === 'ok'
                      ? `In Stock (${currentCount})`
                      : stockState === 'low'
                      ? `Low (${currentCount}/${med.recommendedSafetyStock})`
                      : 'Out of Stock'}
                  </span>
                </div>

                <p className="font-headline text-title-md text-on-surface mt-1 truncate">
                  {med.genericName} · {med.strengthForm}
                </p>
                <p className="font-body text-label-sm text-on-surface-variant truncate">
                  {med.commonReference} · {med.category} · {med.rxRequired ? 'Rx' : 'OTC'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onRestockMedicine(med)}
                className="min-h-[40px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0 hover:bg-primary-container transition-colors"
              >
                {stockState === 'ok' ? 'Update' : 'Restock'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
