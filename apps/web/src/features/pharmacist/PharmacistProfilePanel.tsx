import React from 'react';

export const PharmacistProfilePanel: React.FC<{ pharmacyName: string; onLogout: () => void }> = ({
  pharmacyName,
  onLogout,
}) => (
  <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
    <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg">
      <div className="flex items-center gap-gutter-md">
        <div className="grid size-14 place-items-center rounded-full bg-primary-container text-primary">
          <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">storefront</span>
        </div>
        <div className="min-w-0">
          <h2 className="font-headline text-headline-md text-on-surface truncate">{pharmacyName}</h2>
          <p className="font-body text-label-sm text-on-surface-variant">Pharmacist profile</p>
        </div>
      </div>
      <dl className="mt-gutter-lg space-y-gutter-md border-t border-outline-variant pt-gutter-md font-body text-body-md">
        <div className="flex justify-between gap-gutter-md"><dt className="text-on-surface-variant">Service area</dt><dd className="text-right">Sayre Highway · Bukidnon</dd></div>
      </dl>
    </section>
    <p className="rounded-md bg-warning-container p-gutter-md font-body text-label-sm text-on-warning-container">This account is linked to your botica. Inventory, orders, and receipts are stored on the server.</p>
    <button type="button" onClick={onLogout} className="min-h-[48px] rounded-md border border-outline-variant font-label text-label-lg text-on-surface">Sign out</button>
  </div>
);
