import React from 'react';
import type { DriverQueueTicket, ResetaOrder } from '../../store/medisinaStore';

export const DriverProfilePanel: React.FC<{
  name: string;
  orders: ResetaOrder[];
  activeRuns: DriverQueueTicket[];
  onLogout: () => void;
}> = ({ name, orders, activeRuns, onLogout }) => {
  const completed = orders.filter((order) => order.deliveryStep === 4 && order.rxStatus === 'verified');
  const activeIds = new Set(activeRuns.map((run) => run.id));
  const cashToCollect = orders
    .filter((order) => activeIds.has(order.id) && /cash|cod/i.test(order.paymentNote))
    .reduce((sum, order) => sum + order.totalPrice, 0);

  return (
    <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
      <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <div className="grid size-14 place-items-center rounded-full bg-primary-container text-primary">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">two_wheeler</span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">{name}</h2>
            <p className="font-body text-label-sm text-on-surface-variant">Rider account</p>
          </div>
        </div>
        <dl className="mt-gutter-lg space-y-gutter-md border-t border-outline-variant pt-gutter-md font-body text-body-md">
          <div className="flex justify-between gap-gutter-md"><dt className="text-on-surface-variant">Active runs</dt><dd>{activeRuns.length}</dd></div>
          <div className="flex justify-between gap-gutter-md"><dt className="text-on-surface-variant">Active COD to collect</dt><dd>₱{cashToCollect.toFixed(2)}</dd></div>
          <div className="flex justify-between gap-gutter-md"><dt className="text-on-surface-variant">Completed deliveries</dt><dd>{completed.length}</dd></div>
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
      <p className="rounded-md bg-warning-container p-gutter-md font-body text-label-sm text-on-warning-container">Delivery history comes from your account. Location tracking is not enabled.</p>
      <button type="button" onClick={onLogout} className="min-h-[48px] rounded-md border border-outline-variant font-label text-label-lg text-on-surface">Sign out</button>
    </div>
  );
};
