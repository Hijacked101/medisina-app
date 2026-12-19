import React from 'react';
import type { ResetaOrder, StockItem } from '../../store/medisinaStore';

interface HomePanelProps {
  name: string;
  searchQuery: string;
  activeOrder?: ResetaOrder;
  featuredMedicine?: StockItem;
  onSearchChange: (query: string) => void;
  onOpenMedicines: () => void;
  onOpenOrders: () => void;
}

export const HomePanel: React.FC<HomePanelProps> = ({
  name,
  searchQuery,
  activeOrder,
  featuredMedicine,
  onSearchChange,
  onOpenMedicines,
  onOpenOrders,
}) => (
  <div role="tabpanel" className="flex flex-col gap-gutter-lg">
    <div>
      <p className="font-body text-body-md text-on-surface-variant">Sayre Highway · Bukidnon</p>
      <h2 className="mt-1 font-display text-headline-lg text-on-surface">Good day, {name.split(' ')[0]}</h2>
    </div>

    <form
      className="flex gap-gutter-sm"
      onSubmit={(event) => {
        event.preventDefault();
        onOpenMedicines();
      }}
    >
      <label className="sr-only" htmlFor="home-medicine-search">Search medicines</label>
      <input
        id="home-medicine-search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search medicine or brand"
        className="min-h-[48px] min-w-0 flex-1 rounded-md border border-outline-variant bg-surface-container-lowest px-gutter-md font-body text-body-md text-on-surface placeholder:text-on-surface-variant"
      />
      <button type="submit" aria-label="Search medicines" className="grid size-12 shrink-0 place-items-center rounded-md bg-primary text-on-primary">
        <span className="material-symbols-outlined" aria-hidden="true">search</span>
      </button>
    </form>

    {activeOrder && (
      <button
        type="button"
        onClick={onOpenOrders}
        className="w-full rounded-lg border border-primary/20 bg-primary-container p-gutter-md text-left text-on-primary-container"
      >
        <span className="font-label text-label-sm uppercase tracking-wide">Your latest order</span>
        <span className="mt-1 block font-headline text-title-md">{activeOrder.orderNumber} · {activeOrder.shortMed}</span>
        <span className="mt-1 block font-body text-label-sm">Open your order history for details</span>
      </button>
    )}

    <section aria-labelledby="local-offer-title" className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
      <div className="grid min-h-36 place-items-center bg-surface-container-high text-primary">
        <div className="text-center">
          <span className="material-symbols-outlined text-[40px]" aria-hidden="true">local_pharmacy</span>
          <p className="font-label text-label-sm">Local offer image placeholder</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-gutter-md p-gutter-md">
        <div>
          <h3 id="local-offer-title" className="font-headline text-title-md text-on-surface">Offers from nearby pharmacies</h3>
          <p className="mt-1 font-body text-label-sm text-on-surface-variant">{featuredMedicine ? `See ${featuredMedicine.boticaName} and other local listings.` : 'Browse local medicine listings.'}</p>
        </div>
        <button type="button" onClick={onOpenMedicines} className="min-h-[44px] shrink-0 rounded-md bg-primary px-gutter-md font-label text-label-sm text-on-primary">Browse</button>
      </div>
    </section>

    <section aria-labelledby="medicine-learning-title" className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
      <div className="grid min-h-32 place-items-center bg-surface-container-high text-secondary">
        <div className="text-center">
          <span className="material-symbols-outlined text-[36px]" aria-hidden="true">health_and_safety</span>
          <p className="font-label text-label-sm">Medicine education image placeholder</p>
        </div>
      </div>
      <div className="p-gutter-md">
        <h3 id="medicine-learning-title" className="font-headline text-title-md text-on-surface">Medicine education</h3>
        <p className="mt-1 font-body text-label-sm text-on-surface-variant">Pharmacist-reviewed guidance will appear here. Follow your prescription and ask a pharmacist if you have questions.</p>
        <span className="mt-gutter-sm inline-flex rounded-full bg-warning-container px-gutter-sm py-gutter-xs font-label text-label-sm text-on-warning-container">Content placeholder</span>
      </div>
    </section>
  </div>
);
