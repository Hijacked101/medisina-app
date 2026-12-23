import React, { useEffect, useMemo, useState } from 'react';
import { useMedisina } from '../../store/medisinaStore';
import { ActiveRunTab } from './ActiveRunTab';
import { ChatTab } from './ChatTab';
import {
  buildPinRequestMessage,
  DRIVER_NAME,
  PIN_REQUEST_COOLDOWN_SECONDS,
} from './constants';
import { DriverHeader } from './DriverHeader';
import { QueueTab } from './QueueTab';
import { DriverProfilePanel } from './DriverProfilePanel';
import { BottomNavigation } from '../shared/BottomNavigation';

const MAX_DELIVERY_PIN_ATTEMPTS = 5;
const DELIVERY_PIN_LOCKOUT_MS = 30_000;

type DriverTab = 'run' | 'queue' | 'chat';
type DeliveryPinAttempt = { attempts: number; lockedUntil: number | null };

export const DriverPWA: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const {
    resetaOrders,
    activeOrderId,
    activeOrderIds,
    driverQueue,
    driverMessages,
    advanceDeliveryStep,
    confirmDelivery,
    acceptQueueTicket,
    declineQueueTicket,
    withdrawAcceptedTicket,
    withdrawActiveRun,
    activateQueueTicket,
    setActiveOrderId,
    sendDriverMessage,
  } = useMedisina();

  const [activeTab, setActiveTab] = useState<DriverTab | 'profile'>('queue');
  const [chatInput, setChatInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [deliveryPin, setDeliveryPin] = useState('');
  const [pinError, setPinError] = useState<{ orderId: string; message: string } | null>(null);
  const [pinAttemptsByOrder, setPinAttemptsByOrder] = useState<
    Record<string, DeliveryPinAttempt>
  >({});
  const [pinRequestLockedUntilByOrder, setPinRequestLockedUntilByOrder] = useState<
    Record<string, number>
  >({});
  const [now, setNow] = useState(() => Date.now());

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const activeOrder = useMemo(
    () => resetaOrders.find((order) => order.id === activeOrderId),
    [resetaOrders, activeOrderId]
  );
  const activeRuns = useMemo(
    () =>
      Array.from(new Set([...(activeOrderIds ?? []), activeOrderId].filter(Boolean)))
        .map((orderId) => resetaOrders.find((order) => order.id === orderId))
        .filter((order) => Boolean(order)) as typeof resetaOrders,
    [activeOrderIds, resetaOrders]
  );

  useEffect(() => {
    if (
      !Object.values(pinAttemptsByOrder).some((attempt) => attempt.lockedUntil !== null) &&
      !Object.values(pinRequestLockedUntilByOrder).some(
        (lockedUntil) => lockedUntil > Date.now()
      )
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      setPinAttemptsByOrder((previous) => {
        let changed = false;
        const next = { ...previous };
        Object.entries(previous).forEach(([orderId, attempt]) => {
          if (attempt.lockedUntil !== null && attempt.lockedUntil <= currentTime) {
            next[orderId] = { attempts: 0, lockedUntil: null };
            changed = true;
          }
        });
        return changed ? next : previous;
      });
      setPinRequestLockedUntilByOrder((previous) => {
        let changed = false;
        const next = { ...previous };
        Object.entries(previous).forEach(([orderId, lockedUntil]) => {
          if (lockedUntil <= currentTime) {
            delete next[orderId];
            changed = true;
          }
        });
        return changed ? next : previous;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [pinAttemptsByOrder, pinRequestLockedUntilByOrder]);

  const activePinAttempt = activeOrder
    ? pinAttemptsByOrder[activeOrder.id] ?? { attempts: 0, lockedUntil: null }
    : { attempts: 0, lockedUntil: null };
  const lockedUntil = activePinAttempt.lockedUntil;
  const isPinLocked = lockedUntil !== null && now < lockedUntil;
  const remainingPinAttempts = Math.max(0, MAX_DELIVERY_PIN_ATTEMPTS - activePinAttempt.attempts);
  const remainingLockSeconds =
    isPinLocked && lockedUntil !== null ? Math.ceil((lockedUntil - now) / 1000) : 0;
  const pinRequestLockedUntil = activeOrder
    ? pinRequestLockedUntilByOrder[activeOrder.id] ?? null
    : null;
  const isPinRequestLocked =
    pinRequestLockedUntil !== null && now < pinRequestLockedUntil;
  const pinRequestRemainingSeconds = isPinRequestLocked
    ? Math.ceil((pinRequestLockedUntil - now) / 1000)
    : 0;

  useEffect(() => {
    setDeliveryPin('');
    setPinError(null);
  }, [activeOrder?.id]);

  const stepLabel = useMemo(() => {
    switch (activeOrder?.deliveryStep) {
      case 1:
        return 'Step 1 of 4 · Assigned';
      case 2:
        return 'Step 2 of 4 · Picked Up';
      case 3:
        return 'Step 3 of 4 · In Transit';
      case 4:
        return 'Step 4 of 4 · Delivered';
      default:
        return 'Step 2 of 4 · Picked Up';
    }
  }, [activeOrder?.deliveryStep]);

  const advanceButtonLabel = useMemo(() => {
    switch (activeOrder?.deliveryStep) {
      case 1:
        return 'Confirm Pickup';
      case 2:
        return 'Mark In Transit';
      case 3:
        return 'Complete Delivery';
      case 4:
        return 'Delivery Completed';
      default:
        return 'Mark In Transit';
    }
  }, [activeOrder?.deliveryStep]);

  const handleAdvanceStep = () => {
    if (!activeOrder || activeOrder.deliveryStep >= 3) return;
    const nextStep = activeOrder.deliveryStep + 1;
    advanceDeliveryStep();
    if (nextStep === 2) {
      showToast(`Order ${activeOrder.orderNumber} picked up from botica`);
    } else if (nextStep === 3) {
      showToast('Customer notified: Rider in transit');
    }
  };

  const handleConfirmDelivery = () => {
    if (!activeOrder || activeOrder.deliveryStep !== 3 || isPinLocked) return;

    const ok = confirmDelivery(activeOrder.id, deliveryPin);
    if (ok) {
      setDeliveryPin('');
      setPinError(null);
      setPinAttemptsByOrder((previous) => ({
        ...previous,
        [activeOrder.id]: { attempts: 0, lockedUntil: null },
      }));
      showToast(`Order ${activeOrder.orderNumber} delivered!`);
      return;
    }

    setPinError({
      orderId: activeOrder.id,
      message: 'Delivery PIN not verified. Ask the customer for it and try again.',
    });
    showToast('Delivery PIN not verified. Try again.');
    setNow(Date.now());
    setPinAttemptsByOrder((previous) => {
      const attempt = previous[activeOrder.id];
      const expired =
        attempt?.lockedUntil !== null &&
        attempt?.lockedUntil !== undefined &&
        attempt.lockedUntil <= Date.now();
      const attempts = (expired ? 0 : attempt?.attempts ?? 0) + 1;
      return {
        ...previous,
        [activeOrder.id]: {
          attempts,
          lockedUntil:
            attempts >= MAX_DELIVERY_PIN_ATTEMPTS
              ? Date.now() + DELIVERY_PIN_LOCKOUT_MS
              : null,
        },
      };
    });
  };

  const handleAskCustomerForPin = () => {
    if (!activeOrder || activeOrder.deliveryStep !== 3 || isPinRequestLocked) return;

    sendDriverMessage(
      'driver',
      buildPinRequestMessage(DRIVER_NAME, activeOrder.orderNumber),
      activeOrder.id,
      activeOrder.customerId
    );
    setPinRequestLockedUntilByOrder((previous) => ({
      ...previous,
      [activeOrder.id]: Date.now() + PIN_REQUEST_COOLDOWN_SECONDS * 1000,
    }));
    setNow(Date.now());
    showToast('PIN request sent to customer');
  };

  const handleSendChat = (event: React.FormEvent) => {
    event.preventDefault();
    if (!chatInput.trim()) return;
    sendDriverMessage('driver', chatInput, activeOrder?.id, activeOrder?.customerId);
    setChatInput('');
  };

  const handleQuickReply = (message: string) => {
    sendDriverMessage('driver', message, activeOrder?.id, activeOrder?.customerId);
  };

    return (
      <section
        aria-label="Driver and Delivery PWA"
        className="relative flex min-h-[calc(100vh-9rem)] flex-col bg-surface sm:rounded-lg sm:border sm:border-outline-variant"
      >
        <DriverHeader deliveryStep={activeOrder?.deliveryStep} />

        <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-24">
          <div>
            {activeTab === 'run' && (activeOrder ? (
              <div className="flex flex-col gap-gutter-md">
                {activeRuns.length > 1 && (
                  <div className="rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-sm">
                    <p className="px-gutter-xs pb-gutter-xs font-label text-label-sm text-on-surface-variant">
                      Active runs ({activeRuns.length})
                    </p>
                    <div className="flex gap-gutter-xs overflow-x-auto">
                      {activeRuns.map((run) => (
                        <button
                          key={run.id}
                          type="button"
                          onClick={() => setActiveOrderId(run.id)}
                          className={`min-h-[44px] shrink-0 rounded-md border px-gutter-md font-label text-label-sm ${
                            run.id === activeOrder.id
                              ? 'border-primary bg-primary text-on-primary'
                              : 'border-outline-variant bg-surface-container-low text-on-surface'
                          }`}
                        >
                          {run.orderNumber}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <ActiveRunTab
                activeOrder={activeOrder}
                stepLabel={stepLabel}
                advanceButtonLabel={advanceButtonLabel}
                deliveryPin={deliveryPin}
                isPinLocked={isPinLocked}
                pinError={pinError}
                remainingLockSeconds={remainingLockSeconds}
                isPinRequestLocked={isPinRequestLocked}
                pinRequestRemainingSeconds={pinRequestRemainingSeconds}
                remainingPinAttempts={remainingPinAttempts}
                onDeliveryPinChange={(value) => {
                  setDeliveryPin(value);
                  setPinError(null);
                }}
                onConfirmDelivery={handleConfirmDelivery}
                onAskCustomerForPin={handleAskCustomerForPin}
                onAdvanceStep={handleAdvanceStep}
                onOpenChat={() => setActiveTab('chat')}
                onWithdraw={(reason) => {
                  withdrawActiveRun(activeOrder.id);
                  showToast(`Delivery returned to the queue. Reason: ${reason}`);
                }}
                />
              </div>
            ) : (
              <div className="mt-gutter-lg rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg text-center">
                <span className="material-symbols-outlined text-headline-lg text-primary" aria-hidden="true">route</span>
                <h3 className="mt-gutter-sm font-headline text-title-md text-on-surface">No active delivery</h3>
                <p className="mt-1 font-body text-body-md text-on-surface-variant">Accept an eligible delivery from your queue to start a trip.</p>
                <button type="button" onClick={() => setActiveTab('queue')} className="mt-gutter-md min-h-[44px] rounded-md bg-primary px-gutter-lg font-label text-label-sm text-on-primary">View delivery queue</button>
              </div>
            ))}

            {activeTab === 'queue' && (
              <QueueTab
                driverQueue={driverQueue}
                onAccept={acceptQueueTicket}
                onActivate={activateQueueTicket}
                onDecline={declineQueueTicket}
                onWithdrawAccepted={(ticketId, reason) => {
                  withdrawAcceptedTicket(ticketId);
                  showToast(`Pickup returned to available requests. Reason: ${reason}`);
                }}
                onToast={showToast}
              />
            )}

            {activeTab === 'chat' && (
              <ChatTab
                activeOrder={activeOrder}
                activeOrders={activeRuns}
                driverMessages={driverMessages}
                chatInput={chatInput}
                onChatInputChange={setChatInput}
                onSendChat={handleSendChat}
                onQuickReply={handleQuickReply}
                onSelectOrder={setActiveOrderId}
                onOpenRun={() => setActiveTab('run')}
              />
            )}
            {activeTab === 'profile' && (
              <DriverProfilePanel
                orders={resetaOrders}
                activeOrderIds={activeRuns.map((order) => order.id)}
                onLogout={onLogout}
              />
            )}
          </div>
        </div>

        <BottomNavigation
          ariaLabel="Driver navigation"
          activeId={activeTab}
          items={[
            { id: 'queue', label: 'Queue', icon: 'inventory' , badge: driverQueue.length },
            { id: 'run', label: 'Active trip', icon: 'route' },
            { id: 'chat', label: 'Chats', icon: 'chat' },
            { id: 'profile', label: 'Profile', icon: 'person' },
          ]}
          onSelect={setActiveTab}
        />

        {toastMsg && (
          <div
            role="status"
            className="absolute bottom-4 left-4 right-4 z-30 bg-inverse-surface text-inverse-on-surface px-gutter-lg py-gutter-md rounded-md font-label text-label-sm text-center shadow-lg"
          >
            {toastMsg}
          </div>
        )}
      </section>
    );
  };
