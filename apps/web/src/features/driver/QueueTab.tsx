import React from 'react';
import type { DriverQueueTicket } from '../../store/medisinaStore';

interface QueueTabProps {
  driverQueue: DriverQueueTicket[];
  onAccept: (ticketId: string) => void;
  onActivate: (ticketId: string) => void;
  onDecline: (ticketId: string) => void;
  onToast: (message: string) => void;
  onOpenRun: () => void;
}

export const QueueTab: React.FC<QueueTabProps> = ({
  driverQueue,
  onAccept,
  onActivate,
  onDecline,
  onToast,
  onOpenRun,
}) => (
  <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
    {driverQueue.length === 0 ? (
      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg text-center">
        <p className="font-body text-body-md text-on-surface-variant">
          No pending pickups in your queue.
        </p>
      </div>
    ) : (
      driverQueue.map((ticket) => (
        <article
          key={ticket.id}
          className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-start justify-between gap-gutter-sm">
            <div className="min-w-0">
              <h3 className="font-headline text-title-md text-on-surface">
                {ticket.orderNumber}
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                {ticket.routeLabel}
              </p>
              <p className="font-body text-label-sm text-on-surface-variant mt-gutter-xs">
                {ticket.medSummary} · {ticket.patientName}
              </p>
            </div>
            <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">
              ₱{ticket.totalPrice.toFixed(2)}
            </span>
          </header>

          {!ticket.accepted ? (
            <button
              type="button"
              onClick={() => {
                onAccept(ticket.id);
                onToast(`${ticket.orderNumber} added to your route.`);
              }}
              className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors"
            >
              Accept Pickup
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onActivate(ticket.id);
                onOpenRun();
                onToast(`Switched active run to ${ticket.orderNumber}`);
              }}
              className="min-h-[48px] w-full rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-95 transition-opacity"
            >
              Start Active Run
            </button>
          )}
          {!ticket.accepted && (
            <button
              type="button"
              onClick={() => {
                onDecline(ticket.id);
                onToast(`${ticket.orderNumber} declined and removed from your queue.`);
              }}
              className="min-h-[48px] w-full rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low transition-colors"
            >
              Decline
            </button>
          )}
        </article>
      ))
    )}
  </div>
);
