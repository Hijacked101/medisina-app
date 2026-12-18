import React, { useMemo, useState } from 'react';
import { useMedisina } from '../../store/medisinaStore';

type DriverTab = 'run' | 'queue' | 'chat';

export const DriverPWA: React.FC = () => {
  const {
    resetaOrders,
    activeOrderId,
    driverQueue,
    driverMessages,
    advanceDeliveryStep,
    acceptQueueTicket,
    activateQueueTicket,
    sendDriverMessage,
  } = useMedisina();

  const [activeTab, setActiveTab] = useState<DriverTab>('run');
  const [chatInput, setChatInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const activeOrder = useMemo(
    () => resetaOrders.find((o) => o.id === activeOrderId) ?? resetaOrders[0],
    [resetaOrders, activeOrderId]
  );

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
    if (!activeOrder || activeOrder.deliveryStep >= 4) return;
    const nextStep = activeOrder.deliveryStep + 1;
    advanceDeliveryStep();
    if (nextStep === 2) {
      showToast(`Order ${activeOrder.orderNumber} picked up from botica`);
    } else if (nextStep === 3) {
      showToast('Customer notified: Rider in transit');
    } else if (nextStep === 4) {
      showToast(`Order ${activeOrder.orderNumber} delivered!`);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendDriverMessage('driver', chatInput);
    setChatInput('');
  };

  return (
    <section
      aria-label="Driver and Delivery PWA"
      className="relative flex flex-col bg-surface border border-outline-variant rounded-lg overflow-hidden min-h-[760px]"
    >
      {/* Sticky Rider Header */}
      <header className="sticky top-0 z-10 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              two_wheeler
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-headline text-title-md text-on-surface truncate">
              Kuya Marco · Rider
            </h2>
            <p className="font-body text-label-sm text-on-surface-variant truncate">
              Sayre Hwy Corridor · Active Shift
            </p>
          </div>
        </div>
        <span
          role="status"
          className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-DEFAULT bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
            route
          </span>
          <span>{activeOrder?.deliveryStep === 4 ? 'Shift Ready' : 'On Run'}</span>
        </span>
      </header>

      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-16">
        {/* Segmented Tabs */}
        <div>
          <div
            role="tablist"
            aria-label="Driver views"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs bg-surface-container rounded-md border border-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'run'}
              onClick={() => setActiveTab('run')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'run'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Active Run
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'queue'}
              onClick={() => setActiveTab('queue')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'queue'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Queue ({driverQueue.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'chat'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Chat
            </button>
          </div>

          {/* TAB 1: ACTIVE DELIVERY TICKET */}
          {activeTab === 'run' && activeOrder && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-lg">
              {/* Step Progress Bar */}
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
              </div>

              {/* Pickup & Drop-off Card */}
              <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Pickup Botica
                      </span>
                      <h3 className="font-headline text-title-md text-on-surface">
                        {activeOrder.boticaName}
                      </h3>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {activeOrder.boticaAddress} · {activeOrder.medSummary}
                      </p>
                    </div>
                    <span className="font-mono text-mono-md bg-primary-container text-on-primary px-gutter-sm py-gutter-xs rounded-DEFAULT tabular-nums whitespace-nowrap shrink-0">
                      PIN {activeOrder.pickupPin}
                    </span>
                  </div>

                  <div className="border-t border-outline-variant pt-gutter-md flex items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Drop-off Patient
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
                </div>

                <footer className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                  <button
                    type="button"
                    disabled={activeOrder.deliveryStep >= 4}
                    onClick={handleAdvanceStep}
                    className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container disabled:opacity-65 transition-colors duration-state-change ease-state-change"
                  >
                    {advanceButtonLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className="min-h-[48px] w-full rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low transition-colors"
                  >
                    Message Customer
                  </button>
                </footer>
              </article>
            </div>
          )}

          {/* TAB 2: STORE-ASSIGNED QUEUE */}
          {activeTab === 'queue' && (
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
                          acceptQueueTicket(ticket.id);
                          showToast(`${ticket.orderNumber} added to your route.`);
                        }}
                        className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors"
                      >
                        Accept Pickup
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          activateQueueTicket(ticket.id);
                          setActiveTab('run');
                          showToast(`Switched active run to ${ticket.orderNumber}`);
                        }}
                        className="min-h-[48px] w-full rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-95 transition-opacity"
                      >
                        Start Active Run
                      </button>
                    )}
                  </article>
                ))
              )}
            </div>
          )}

          {/* TAB 3: DRIVER-TO-CUSTOMER CHAT */}
          {activeTab === 'chat' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm gap-gutter-sm">
                  <div className="min-w-0">
                    <h3 className="font-headline text-title-md text-on-surface truncate">
                      {activeOrder?.caregiverName ?? 'Caregiver Maria Santos'}
                    </h3>
                    <p className="font-body text-label-sm text-on-surface-variant truncate">
                      Order {activeOrder?.orderNumber ?? '#MDS-4082'} · Purok 4, Valencia
                    </p>
                  </div>
                  <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-gutter-sm py-gutter-xs rounded-DEFAULT whitespace-nowrap shrink-0">
                    {activeOrder?.deliveryStep === 4 ? 'Delivered' : 'Active Run'}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-sm max-h-[260px] overflow-y-auto pr-gutter-xs">
                  {driverMessages.map((msg) => {
                    const isSelf = msg.sender === 'driver';
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-md p-gutter-sm max-w-[85%] ${
                          isSelf
                            ? 'bg-primary text-on-primary self-end'
                            : 'bg-surface-container-low text-on-surface self-start'
                        }`}
                      >
                        <p className="font-body text-body-md">{msg.text}</p>
                        <span
                          className={`font-mono text-mono-sm ${
                            isSelf ? 'text-on-primary-container' : 'text-on-surface-variant'
                          }`}
                        >
                          {msg.timestamp}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSendChat}
                  className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Update customer..."
                    className="flex-1 min-h-[44px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0"
                  >
                    Send
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Local Toast Feedback */}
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
