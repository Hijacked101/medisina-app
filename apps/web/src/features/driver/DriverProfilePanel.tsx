import React from 'react';
import type { ResetaOrder } from '../../store/medisinaStore';
import { DRIVER_NAME } from './constants';

export const DriverProfilePanel: React.FC<{ orders: ResetaOrder[]; onLogout: () => void }> = ({ orders, onLogout }) => {
  const completed = orders.filter((order) => order.deliveryStep === 4 && order.rxStatus === 'verified');

  return (
    <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
      <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <div className="grid size-14 place-items-center rounded-full bg-primary-container text-primary">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">two_wheeler</span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">{DRIVER_NAME}</h2>
            <p className="font-body text-label-sm text-on-surface-variant">Driver demo profile</p>
          </div>
        </div>
        <dl className="mt-gutter-lg space-y-gutter-md border-t border-outline-variant pt-gutter-md font-body text-body-md">
          <div className="flex justify-between gap-gutter-md"><dt className="text-on-surface-variant">Service area</dt><dd>Sayre Highway</dd></div>
          <div className="flex justify-between gap-gutter-md"><dt className="text-on-surface-variant">Completed demo deliveries</dt><dd>{completed.length}</dd></div>
        </dl>
      </section>
      <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-md">
        <h3 className="font-headline text-title-md text-on-surface">Delivery history</h3>
        {completed.length === 0 ? (
          <p className="mt-gutter-sm font-body text-body-md text-on-surface-variant">Completed deliveries will appear here.</p>
        ) : completed.map((order) => (
          <p key={order.id} className="mt-gutter-sm border-t border-outline-variant pt-gutter-sm font-body text-body-md text-on-surface">{order.orderNumber} · {order.patientName} · PIN verified</p>
        ))}
      </section>
      <p className="rounded-md bg-warning-container p-gutter-md font-body text-label-sm text-on-warning-container">This profile and delivery history use local demo data. Location tracking is not enabled.</p>
      <button type="button" onClick={onLogout} className="min-h-[48px] rounded-md border border-outline-variant font-label text-label-lg text-on-surface">Sign out of demo</button>
    </div>
  );
};
