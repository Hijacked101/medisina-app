import React, { useState } from 'react';
import type { ResetaOrder } from '../../store/medisinaStore';
import { DeclineRunDialog } from './DeclineRunDialog';

interface ActiveRunTabProps {
  activeOrder: ResetaOrder;
  stepLabel: string;
  advanceButtonLabel: string;
  deliveryPin: string;
  isPinLocked: boolean;
  pinError: { orderId: string; message: string } | null;
  remainingLockSeconds: number;
  isPinRequestLocked: boolean;
  pinRequestRemainingSeconds: number;
  remainingPinAttempts?: number;
  onDeliveryPinChange: (value: string) => void;
  onConfirmDelivery: () => void;
  onAskCustomerForPin: () => void;
  onAdvanceStep: () => void;
  onOpenChat: () => void;
  onWithdraw: (reason: string) => void;
}

const deliveryStepDetails = [
  'Go to the pickup botica and collect the order.',
  'Head to the customer drop-off with the order.',
  'At drop-off, ask the customer for their 4-digit delivery PIN.',
  'Delivery confirmed with the customer’s PIN.',
] as const;

export const ActiveRunTab: React.FC<ActiveRunTabProps> = ({
  activeOrder,
  stepLabel,
  advanceButtonLabel,
  deliveryPin,
  isPinLocked,
  pinError,
  remainingLockSeconds,
  isPinRequestLocked,
  pinRequestRemainingSeconds,
  remainingPinAttempts,
  onDeliveryPinChange,
  onConfirmDelivery,
  onAskCustomerForPin,
  onAdvanceStep,
  onOpenChat,
  onWithdraw,
}) => (
  <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-lg">
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-mono text-mono-sm text-primary tabular-nums">
          ORDER {activeOrder.orderNumber}
        </span>
        <span className="font-label text-label-sm text-secondary whitespace-nowrap">
          {stepLabel}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-gutter-xs">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-2 rounded-full transition-colors ${
              step <= activeOrder.deliveryStep
                ? 'bg-secondary'
                : 'bg-surface-container-high'
            }`}
          />
        ))}
      </div>
      <p className="font-body text-label-sm text-on-surface-variant">
        {deliveryStepDetails[activeOrder.deliveryStep - 1]}
      </p>
    </div>

    <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <span className="font-label text-label-sm text-on-surface-variant">
              Pickup location
            </span>
            <h3 className="font-headline text-title-md text-on-surface">
              {activeOrder.boticaName}
            </h3>
            <p className="font-body text-body-md text-on-surface-variant">
              {activeOrder.boticaAddress} · {activeOrder.medSummary}
            </p>
          </div>
          <WithdrawActiveRun
            order={activeOrder}
            onWithdraw={onWithdraw}
          />
        </div>

        <div className="border-t border-outline-variant pt-gutter-md flex items-start justify-between gap-gutter-sm">
          <div className="min-w-0">
            <span className="font-label text-label-sm text-on-surface-variant">
              Delivery recipient
            </span>
            <h4 className="font-headline text-title-md text-on-surface">
              {activeOrder.patientName}
            </h4>
            <p className="font-body text-body-md text-on-surface-variant">
              {activeOrder.dropoffAddress}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono text-mono-md text-primary tabular-nums">
              ₱{activeOrder.totalPrice.toFixed(2)}
            </span>
            <p className="font-body text-label-sm text-on-surface-variant">
              {activeOrder.paymentNote}
            </p>
          </div>
        </div>

        <a
          href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${activeOrder.boticaAddress}, ${activeOrder.boticaName}`)}&destination=${encodeURIComponent(activeOrder.dropoffAddress)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low px-gutter-md font-label text-label-sm text-primary"
        >
          <span className="material-symbols-outlined" aria-hidden="true">map</span>
          Open route in Google Maps
        </a>
        <p className="font-body text-label-sm text-on-surface-variant">Route link uses the saved demo addresses. Live rider location is not shared.</p>
      </div>

      <footer className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
        {activeOrder.deliveryStep === 3 ? (
          <>
            <label
              htmlFor="delivery-pin"
              className="font-label text-label-sm text-on-surface"
            >
              4-digit delivery PIN
            </label>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-gutter-sm">
              <input
                id="delivery-pin"
                type="text"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                aria-label="Enter the customer's 4-digit delivery PIN"
                value={deliveryPin}
                disabled={isPinLocked}
                onChange={(event) =>
                  onDeliveryPinChange(event.target.value.replace(/\D/g, '').slice(0, 4))
                }
                aria-describedby={[
                  remainingPinAttempts !== undefined ? 'delivery-pin-attempts' : undefined,
                  pinError?.orderId === activeOrder.id ? 'delivery-pin-error' : undefined,
                  isPinLocked ? 'delivery-pin-lockout' : undefined,
                ].filter(Boolean).join(' ') || undefined}
                className="min-h-[48px] w-full rounded-md border border-outline-variant bg-surface-container-low px-gutter-sm text-center font-mono text-mono-md tabular-nums tracking-[0.35em] text-on-surface disabled:opacity-65"
              />
              <button
                type="button"
                disabled={isPinLocked}
                onClick={onConfirmDelivery}
                className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container disabled:opacity-65 transition-colors duration-state-change ease-state-change"
              >
                Complete Delivery
              </button>
            </div>
            {remainingPinAttempts !== undefined && (
              <p id="delivery-pin-attempts" className={`font-body text-label-sm ${remainingPinAttempts <= 2 ? 'text-error' : 'text-on-surface-variant'}`}>
                {remainingPinAttempts === 1 ? '1 attempt remaining' : `${remainingPinAttempts} attempts remaining`}
              </p>
            )}
            {pinError?.orderId === activeOrder.id && (
              <p
                id="delivery-pin-error"
                role="alert"
                className="font-body text-label-sm text-error"
              >
                {pinError.message}
              </p>
            )}
            {isPinLocked && (
              <p id="delivery-pin-lockout" role="status" className="font-body text-label-sm text-error">
                Too many failed attempts. Try again in {remainingLockSeconds} seconds.
              </p>
            )}
            <button
              type="button"
              disabled={isPinRequestLocked}
              onClick={onAskCustomerForPin}
              className="min-h-[48px] w-full rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low disabled:opacity-65 transition-colors"
            >
              {isPinRequestLocked
                ? `Request sent (${pinRequestRemainingSeconds}s)`
                : 'Ask customer for PIN'}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={activeOrder.deliveryStep >= 4}
            onClick={onAdvanceStep}
            className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container disabled:opacity-65 transition-colors duration-state-change ease-state-change"
          >
            {advanceButtonLabel}
          </button>
        )}
        {activeOrder.deliveryStep === 4 && (
          <p role="status" className="font-label text-label-sm text-success">
            PIN verified
          </p>
        )}
        <button
          type="button"
          onClick={onOpenChat}
          className="min-h-[48px] w-full rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low transition-colors"
        >
          Message Customer
        </button>
      </footer>
    </article>
  </div>
);

const WithdrawActiveRun: React.FC<{
  order: ResetaOrder;
  onWithdraw: (reason: string) => void;
}> = ({ order, onWithdraw }) => {
  const [isOpen, setIsOpen] = useState(false);
  const canWithdraw = order.deliveryStep === 1;

  return (
    <>
      <button
        type="button"
        disabled={!canWithdraw}
        title={canWithdraw ? 'Withdraw this delivery' : 'A delivery cannot be withdrawn after pickup'}
        onClick={() => setIsOpen(true)}
        className="inline-flex min-h-[44px] shrink-0 items-center gap-gutter-xs rounded-md border border-error px-gutter-sm font-label text-label-sm text-error disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="material-symbols-outlined" aria-hidden="true">assignment_return</span>
        Withdraw
      </button>
      {isOpen && (
        <DeclineRunDialog
          subject={order.orderNumber}
          onCancel={() => setIsOpen(false)}
          onConfirm={(reason) => {
            onWithdraw(reason);
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
};
