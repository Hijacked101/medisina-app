import React, { useState } from 'react';
import type { DriverQueueTicket } from '../../store/medisinaStore';
import { DeclineRunDialog } from './DeclineRunDialog';

interface QueueTabProps {
  driverQueue: DriverQueueTicket[];
  onAccept: (ticketId: string) => void;
  onActivate: (ticketId: string) => void;
  onDecline: (ticketId: string) => void;
  onWithdrawAccepted: (ticketId: string, reason: string) => void;
  onToast: (message: string) => void;
}

type QueueFilter = 'all' | 'available' | 'accepted';

const FILTER_EMPTY_STATES: Record<QueueFilter, { title: string; description: string }> = {
  all: { title: 'No pickups in your queue yet', description: 'New pickup requests will appear here.' },
  available: { title: 'No available pickups right now', description: 'Check back when a new pickup request comes in.' },
  accepted: { title: 'No accepted pickups yet', description: 'Accept an available pickup to see it here.' },
};

export const QueueTab: React.FC<QueueTabProps> = ({
  driverQueue,
  onAccept,
  onActivate,
  onDecline,
  onWithdrawAccepted,
  onToast,
}) => {
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [withdrawTicket, setWithdrawTicket] = useState<DriverQueueTicket | null>(null);
  const availableCount = driverQueue.filter((ticket) => !ticket.accepted).length;
  const acceptedCount = driverQueue.length - availableCount;
  const filters: { id: QueueFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: driverQueue.length },
    { id: 'available', label: 'Available', count: availableCount },
    { id: 'accepted', label: 'Accepted', count: acceptedCount },
  ];
  const visibleTickets = [...driverQueue]
    .sort((left, right) => Number(left.accepted) - Number(right.accepted))
    .filter((ticket) => filter === 'all' || ticket.accepted === (filter === 'accepted'));

  return (
    <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
      <div role="group" aria-label="Filter pickup queue" className="grid grid-cols-3 gap-gutter-xs rounded-md bg-surface-container-low p-gutter-xs">
        {filters.map(({ id, label, count }) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
            className={`min-h-[44px] rounded-md px-gutter-xs font-label text-label-sm transition-colors ${filter === id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-lowest'}`}>
            {label} <span className="tabular-nums">({count})</span>
          </button>
        ))}
      </div>
      {visibleTickets.length === 0 ? (
        <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg text-center">
          <span className="material-symbols-outlined text-headline-lg text-primary" aria-hidden="true">inventory_2</span>
          <h3 className="mt-gutter-sm font-headline text-title-md text-on-surface">{FILTER_EMPTY_STATES[filter].title}</h3>
          <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">{FILTER_EMPTY_STATES[filter].description}</p>
        </div>
      ) : visibleTickets.map((ticket) => {
        const [pickupLocation, ...dropoffParts] = ticket.routeLabel.split('→').map((part) => part.trim());
        const dropoffLocation = dropoffParts.join(' → ') || 'Destination not provided';
        return (
          <article key={ticket.id} className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-lg">
            <header className="flex items-start justify-between gap-gutter-sm">
              <h3 className="min-w-0 font-headline text-title-md text-on-surface">{ticket.orderNumber}</h3>
              <span className={`inline-flex shrink-0 items-center gap-gutter-xs rounded-DEFAULT px-gutter-sm py-gutter-xs font-label text-label-sm ${ticket.accepted ? 'bg-primary-container text-on-primary-container' : 'bg-success-container text-on-success-container'}`}>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">{ticket.accepted ? 'check_circle' : 'schedule'}</span>
                {ticket.accepted ? 'Accepted' : 'Available'}
              </span>
            </header>
            <div className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-md">
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined mt-0.5 text-primary" aria-hidden="true">storefront</span>
                <div className="min-w-0"><p className="font-label text-label-sm text-on-surface-variant">Pickup</p><p className="font-body text-body-md text-on-surface">{pickupLocation || ticket.routeLabel}</p></div>
              </div>
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined mt-0.5 text-primary" aria-hidden="true">location_on</span>
                <div className="min-w-0"><p className="font-label text-label-sm text-on-surface-variant">Drop-off</p><p className="font-body text-body-md text-on-surface">{dropoffLocation}</p><p className="font-body text-label-sm text-on-surface-variant">{ticket.patientName}</p></div>
              </div>
            </div>
            <div className="flex items-start gap-gutter-sm border-t border-outline-variant pt-gutter-md">
              <span className="material-symbols-outlined text-primary" aria-hidden="true">medication</span>
              <div className="min-w-0"><p className="font-label text-label-sm text-on-surface-variant">Medicine</p><p className="font-body text-body-md text-on-surface">{ticket.medSummary}</p></div>
            </div>
            <div className="flex items-end justify-between gap-gutter-md border-t border-outline-variant pt-gutter-md">
              <span className="font-label text-label-sm text-on-surface-variant">Order total</span>
              <span className="font-mono text-headline-md text-primary tabular-nums">₱{ticket.totalPrice.toFixed(2)}</span>
            </div>
            {!ticket.accepted ? (
              <>
                <button type="button" onClick={() => { onAccept(ticket.id); onToast(`${ticket.orderNumber} added to your route.`); }}
                  className="min-h-[48px] w-full rounded-md bg-primary font-label text-label-lg text-on-primary transition-colors hover:bg-primary-container">Accept Pickup</button>
                <button type="button" onClick={() => {
                  if (!window.confirm(`Decline ${ticket.orderNumber}? This will remove it from your queue.`)) return;
                  onDecline(ticket.id);
                  onToast(`${ticket.orderNumber} declined and removed from your queue.`);
                }} className="min-h-[48px] w-full rounded-md border border-outline-variant bg-surface-container-lowest font-label text-label-lg text-primary transition-colors hover:bg-surface-container-low">Decline</button>
              </>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-gutter-sm">
                <button type="button" onClick={() => {
                  onActivate(ticket.id);
                  onToast(`${ticket.orderNumber} started. You can open it from Active trip.`);
                }}
                  className="min-h-[48px] rounded-md bg-secondary px-gutter-sm font-label text-label-md text-on-secondary transition-opacity hover:opacity-95">Start Active Run</button>
                <button type="button" onClick={() => setWithdrawTicket(ticket)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-gutter-xs rounded-md border border-error px-gutter-sm font-label text-label-sm text-error"
                  aria-label={`Withdraw ${ticket.orderNumber}`}>
                  <span className="material-symbols-outlined" aria-hidden="true">assignment_return</span>
                  Withdraw
                </button>
              </div>
            )}
          </article>
        );
      })}
      {withdrawTicket && (
        <DeclineRunDialog
          subject={withdrawTicket.orderNumber}
          onCancel={() => setWithdrawTicket(null)}
          onConfirm={(reason) => {
            onWithdrawAccepted(withdrawTicket.id, reason);
            setWithdrawTicket(null);
          }}
        />
      )}
    </div>
  );
};
