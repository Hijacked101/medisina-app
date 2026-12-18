import React, { useMemo, useState } from 'react';
import { StockItem, useMedisina } from '../../store/medisinaStore';

type CustomerTab = 'find' | 'reminders' | 'chat';
type ChatChannel = 'pharma' | 'driver';

const QUICK_SEARCHES = ['Amlodipine 5mg', 'Losartan', 'Metformin', 'Amoxicillin', 'All'];

export const CustomerPWA: React.FC = () => {
  const {
    seniorDiscount,
    setSeniorDiscount,
    searchQuery,
    setSearchQuery,
    stockItems,
    resetaOrders,
    activeOrderId,
    reminders,
    pharmaMessages,
    driverMessages,
    pingBotica,
    createPreorder,
    markReminderTaken,
    snoozeReminder,
    sendPharmaMessage,
    sendDriverMessage,
  } = useMedisina();

  const [activeTab, setActiveTab] = useState<CustomerTab>('find');
  const [chatChannel, setChatChannel] = useState<ChatChannel>('pharma');
  const [modalItem, setModalItem] = useState<StockItem | null>(null);
  const [preorderQty, setPreorderQty] = useState<number>(30);
  const [resetaFilename, setResetaFilename] = useState<string>('No prescription photo selected');
  const [pharmaInput, setPharmaInput] = useState('');
  const [driverInput, setDriverInput] = useState('');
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

  const activeOrderStatusText = useMemo(() => {
    if (!activeOrder) return 'No active order';
    switch (activeOrder.deliveryStep) {
      case 1:
        return activeOrder.rxStatus === 'verified'
          ? 'Rx verified · Rider pickup'
          : 'Pre-order · Rx screening';
      case 2:
        return 'Rider en route · 4m away';
      case 3:
        return 'In transit · 2m away';
      case 4:
        return 'Delivered · Completed';
    }
  }, [activeOrder]);

  const filteredStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return stockItems;
    return stockItems.filter((item) => {
      const haystack = `${item.boticaName} ${item.medName} ${item.distanceLabel}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [stockItems, searchQuery]);

  const uniqueBoticaCount = useMemo(() => {
    return new Set(stockItems.map((s) => s.boticaId)).size;
  }, [stockItems]);

  const formatPrice = (base: number) => {
    const finalPrice = seniorDiscount ? base * 0.8 : base;
    return `₱${finalPrice.toFixed(2)}`;
  };

  const handleOpenModal = (item: StockItem) => {
    setModalItem(item);
    setPreorderQty(30);
    setResetaFilename('No prescription photo selected');
  };

  const handleConfirmPreorder = () => {
    if (!modalItem) return;
    const created = createPreorder(modalItem, preorderQty);
    setModalItem(null);
    showToast(`Demo order ${created.orderNumber} saved on this device. It was not sent.`);
  };

  const handlePing = (item: StockItem) => {
    pingBotica(item.id);
    showToast(`Demo stock ping saved. ${item.boticaName.split('—')[0].trim()} was not notified.`);
  };

  const handleSendPharma = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pharmaInput.trim()) return;
    sendPharmaMessage('customer', pharmaInput);
    setPharmaInput('');
  };

  const handleSendDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverInput.trim()) return;
    sendDriverMessage('customer', driverInput);
    setDriverInput('');
  };

  return (
    <section
      aria-label="Customer and Patient PWA"
      className="relative flex flex-col bg-surface border border-outline-variant rounded-lg overflow-hidden min-h-[760px]"
    >
      {/* Sticky App Header */}
      <header className="sticky top-0 z-10 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              local_pharmacy
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-headline text-title-md text-on-surface truncate">Medisina</h2>
            <p className="font-body text-label-sm text-on-surface-variant truncate">
              Sayre Hwy · Bukidnon
            </p>
          </div>
        </div>
        <span
          role="status"
          className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-DEFAULT bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
            verified
          </span>
          <span>Patient PWA</span>
        </span>
      </header>

      {/* Main Content */}
      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-16">
        {/* Active Order Status-Strip */}
        {activeOrder && (
          <section
            aria-label="Active order status"
            className="bg-primary-container text-on-primary-container rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm"
          >
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex items-center gap-gutter-sm flex-wrap">
                <span className="font-mono text-mono-sm text-primary bg-surface-container-lowest px-gutter-xs py-gutter-xs rounded-sm tabular-nums">
                  {activeOrder.orderNumber}
                </span>
                <span className="font-label text-label-sm text-on-primary">
                  {activeOrderStatusText}
                </span>
              </div>
              <p className="font-body text-body-md text-on-primary-container truncate">
                {activeOrder.shortMed} · Pickup PIN{' '}
                <span className="font-mono text-mono-sm text-on-primary tabular-nums">
                  {activeOrder.pickupPin}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('chat');
                setChatChannel('driver');
              }}
              aria-label="Message driver or pharmacist"
              className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-primary text-on-primary shrink-0 hover:bg-primary/90 transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                chat
              </span>
            </button>
          </section>
        )}

        <aside
          role="note"
          className="bg-warning-container text-on-warning-container border border-outline-variant rounded-md p-gutter-md"
        >
          <p className="font-label text-label-sm">
            Demo only. Orders, stock pings, and chats stay in this browser. No pharmacy or rider is
            contacted. Reminder actions do not schedule alarms or notifications.
          </p>
        </aside>

        {/* Segmented Role Workflow Tabs */}
        <div>
          <div
            role="tablist"
            aria-label="Customer views"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs bg-surface-container rounded-md border border-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'find'}
              onClick={() => setActiveTab('find')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'find'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Find Meds
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reminders'}
              onClick={() => setActiveTab('reminders')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'reminders'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Reminders ({reminders.length})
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
              Chats (2)
            </button>
          </div>

          {/* TAB 1: FIND MEDS & PRE-ORDER */}
          {activeTab === 'find' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface">
                    Search generic or brand (PNDF)
                  </span>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-gutter-md pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Amlodipine, Losartan, Metformin..."
                      className="w-full min-h-[48px] pl-10 pr-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </label>

                {/* Quick search selector */}
                <div className="flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs">
                  {QUICK_SEARCHES.map((term) => {
                    const targetValue = term === 'All' ? '' : term;
                    const isSelected =
                      term === 'All'
                        ? searchQuery.trim() === ''
                        : searchQuery.trim().toLowerCase() === term.toLowerCase();
                    return (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(targetValue)}
                        className={`min-h-[34px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap shrink-0 border transition-colors duration-state-change ${
                          isSelected
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:text-on-surface'
                        }`}
                      >
                        {term}
                      </button>
                    );
                  })}
                </div>

                {/* Senior / PWD Discount Toggle */}
                <div className="flex items-center justify-between gap-gutter-sm bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className="material-symbols-outlined text-title-md text-secondary shrink-0"
                      aria-hidden="true"
                    >
                      loyalty
                    </span>
                    <span className="font-label text-label-sm text-on-surface truncate">
                      Estimate senior discount (20%)
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={seniorDiscount}
                    onClick={() => setSeniorDiscount(!seniorDiscount)}
                    className={`min-h-[36px] px-gutter-md rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change ${
                      seniorDiscount
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {seniorDiscount ? 'ON · -20%' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* PNDF Generic Savings Callout */}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('Generic');
                  showToast('Showing PNDF Generic matches along Sayre Hwy');
                }}
                className="w-full text-left bg-secondary-container text-on-secondary-container border border-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm hover:opacity-95 transition-opacity"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-secondary-container">
                    PNDF Generic Match
                  </span>
                  <p className="font-body text-body-md text-on-secondary-container">
                    Save <span className="font-mono text-mono-md tabular-nums">₱18.50</span>/tab
                    vs. branded Norvasc
                  </p>
                </div>
                <span
                  className="material-symbols-outlined text-headline-md text-on-secondary-container shrink-0"
                  aria-hidden="true"
                >
                  savings
                </span>
              </button>

              {/* Nearby Boticas List */}
              <section aria-label="Demo nearby boticas" className="flex flex-col gap-gutter-md">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-headline text-headline-md text-on-surface">Nearby Boticas</h3>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {uniqueBoticaCount} along Sayre Hwy
                  </span>
                </div>

                {filteredStock.length === 0 ? (
                  <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg text-center flex flex-col gap-gutter-sm">
                    <p className="font-body text-body-md text-on-surface-variant">
                      No matching stock found for "{searchQuery}".
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-sm self-center"
                    >
                      Show all Sayre Hwy stock
                    </button>
                  </div>
                ) : (
                  filteredStock.map((item) => {
                    const isConfirmed = item.status === 'confirmed';
                    return (
                      <article
                        key={item.id}
                        className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
                      >
                        <header className="flex items-start justify-between gap-gutter-sm">
                          <div className="flex flex-col gap-gutter-xs min-w-0">
                            <h4 className="font-headline text-title-md text-on-surface">
                              {item.boticaName}
                            </h4>
                            <p className="font-body text-body-md text-on-surface-variant">
                              {item.distanceLabel}
                            </p>
                          </div>
                          <span
                            role="status"
                            className={`shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-DEFAULT font-label text-label-sm whitespace-nowrap ${
                              isConfirmed
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-warning-container text-on-warning-container'
                            }`}
                          >
                            <span
                              className="material-symbols-outlined text-label-lg"
                              aria-hidden="true"
                            >
                              {isConfirmed ? 'verified' : 'schedule'}
                            </span>
                            <span>{item.statusLabel}</span>
                          </span>
                        </header>

                        <div className="flex items-center justify-between gap-gutter-sm bg-surface-container-low rounded-DEFAULT p-gutter-sm">
                          <div className="min-w-0">
                            <p className="font-label text-label-lg text-on-surface truncate">
                              {item.medName}
                            </p>
                            <p className="font-body text-label-sm text-on-surface-variant">
                              {item.stockCount} {item.stockCount === 1 ? 'tab' : 'tabs'}
                              {item.status === 'low' ? ' left' : ''} ·{' '}
                              {item.rxRequired ? 'Rx required' : 'OTC'}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono text-mono-md text-primary tabular-nums">
                              {formatPrice(item.basePrice)}
                            </p>
                            <p className="font-body text-label-sm text-on-surface-variant">
                              {isConfirmed ? 'per tab' : 'per tab (est.)'}
                            </p>
                          </div>
                        </div>

                        <footer className="flex items-center gap-gutter-sm">
                          {isConfirmed ? (
                            <button
                              type="button"
                              onClick={() => handleOpenModal(item)}
                              className="flex-1 inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change ease-state-change whitespace-nowrap"
                            >
                              Pre-Order with Reseta
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={item.pingSent}
                              onClick={() => handlePing(item)}
                              className="flex-1 inline-flex items-center justify-center min-h-[48px] px-gutter-lg rounded-md bg-surface-container-lowest border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low disabled:opacity-60 transition-colors duration-state-change ease-state-change whitespace-nowrap"
                            >
                              {item.pingSent
                                ? 'Ping Sent · Awaiting Reply'
                                : 'Ping Pharmacist (<5m)'}
                            </button>
                          )}
                        </footer>
                      </article>
                    );
                  })
                )}
              </section>
            </div>
          )}

          {/* TAB 2: OFFLINE PILL REMINDERS */}
          {activeTab === 'reminders' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-lg">
              <div className="bg-warning-container text-on-warning-container border border-outline-variant rounded-md p-gutter-md flex items-start gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-md shrink-0"
                  aria-hidden="true"
                >
                  health_and_safety
                </span>
                <p className="font-body text-body-md">
                  These reminders only record demo actions in this browser. They do not sound or
                  notify you. Always{' '}
                  <strong className="font-semibold">verify with your pharmacist</strong> before
                  changing intervals.
                </p>
              </div>

              {reminders.map((rem) => {
                const isTaken = rem.status === 'taken';
                return (
                  <article
                    key={rem.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
                  >
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <div>
                        <h3 className="font-headline text-title-md text-on-surface">
                          {rem.medName}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {rem.schedule}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-DEFAULT tabular-nums whitespace-nowrap shrink-0 ${
                          isTaken
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-container text-on-surface'
                        }`}
                      >
                        {rem.statusBadge}
                      </span>
                    </header>

                    <p className="font-body text-label-sm text-secondary">{rem.verifiedBy}</p>

                    {!isTaken && (
                      <footer className="grid grid-cols-2 gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => {
                            markReminderTaken(rem.id);
                            showToast('Demo dose status saved on this device. No alarm is scheduled.');
                          }}
                          className="min-h-[48px] px-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:opacity-95 transition-opacity whitespace-nowrap"
                        >
                          Mark Taken
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            snoozeReminder(rem.id);
                            showToast('Demo reminder status updated. No notification is scheduled.');
                          }}
                          className="min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-low transition-colors whitespace-nowrap"
                        >
                          {rem.status === 'snoozed' ? 'Snoozed 15m' : 'Snooze 15m'}
                        </button>
                      </footer>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* TAB 3: ROLE-SEPARATED CHATS */}
          {activeTab === 'chat' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-2 gap-gutter-xs p-gutter-xs bg-surface-container rounded-md border border-outline-variant">
                <button
                  type="button"
                  onClick={() => setChatChannel('pharma')}
                  className={`min-h-[40px] rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors ${
                    chatChannel === 'pharma'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Pharmacist Chat
                </button>
                <button
                  type="button"
                  onClick={() => setChatChannel('driver')}
                  className={`min-h-[40px] rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors ${
                    chatChannel === 'driver'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Driver Chat
                </button>
              </div>

              {chatChannel === 'pharma' ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                    <div>
                      <h3 className="font-headline text-title-md text-on-surface">
                        RPh. Elena Cruz
                      </h3>
                      <p className="font-body text-label-sm text-on-surface-variant">
                        Botica San Jose · Reseta Pre-Screening
                      </p>
                    </div>
                    <span className="font-label text-label-sm text-secondary bg-success-container text-on-success-container px-gutter-sm py-gutter-xs rounded-DEFAULT whitespace-nowrap">
                      Online
                    </span>
                  </div>

                  <div className="flex flex-col gap-gutter-sm max-h-[260px] overflow-y-auto pr-gutter-xs">
                    {pharmaMessages.map((msg) => {
                      const isSelf = msg.sender === 'customer';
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
                    onSubmit={handleSendPharma}
                    className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant"
                  >
                    <input
                      type="text"
                      value={pharmaInput}
                      onChange={(e) => setPharmaInput(e.target.value)}
                      placeholder="Ask RPh. Elena..."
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
              ) : (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm gap-gutter-sm">
                    <div className="min-w-0">
                      <h3 className="font-headline text-title-md text-on-surface truncate">
                        Kuya Marco Villanueva
                      </h3>
                      <p className="font-body text-label-sm text-on-surface-variant truncate">
                        Active Delivery · Order {activeOrder?.orderNumber ?? '#MDS-4082'}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-gutter-sm py-gutter-xs rounded-DEFAULT whitespace-nowrap shrink-0">
                      {activeOrder?.deliveryStep === 4 ? 'Delivered' : 'In Transit'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-gutter-sm max-h-[260px] overflow-y-auto pr-gutter-xs">
                    {driverMessages.map((msg) => {
                      const isSelf = msg.sender === 'customer';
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
                    onSubmit={handleSendDriver}
                    className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant"
                  >
                    <input
                      type="text"
                      value={driverInput}
                      onChange={(e) => setDriverInput(e.target.value)}
                      placeholder="Message rider..."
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
              )}
            </div>
          )}
        </div>
      </div>

      {/* Inline Pre-Order & Reseta Sheet Modal */}
      {modalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-med-title"
          className="fixed inset-0 z-40 bg-on-surface/50 flex items-end sm:items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md shadow-xl">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h3 id="modal-med-title" className="font-headline text-headline-md text-on-surface">
                  {modalItem.medName}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {modalItem.boticaName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                aria-label="Close pre-order sheet"
                className="w-11 h-11 rounded-md border border-outline-variant flex items-center justify-center shrink-0 hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            <label className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm cursor-pointer hover:bg-surface-container transition-colors">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span
                  className="material-symbols-outlined text-headline-md text-primary shrink-0"
                  aria-hidden="true"
                >
                  receipt_long
                </span>
                <div className="min-w-0">
                  <p className="font-label text-label-lg text-on-surface truncate">
                    {resetaFilename}
                  </p>
                  <p className="font-body text-label-sm text-on-surface-variant">
                    Demo only. The image is not uploaded or saved. Pharmacy staff must verify the
                    original prescription and discount eligibility.
                  </p>
                </div>
              </div>
              <span className="font-label text-label-sm text-secondary shrink-0">Filename only</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setResetaFilename(`Reseta: ${file.name}`);
                }}
              />
            </label>

            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant">Quantity</span>
              <div className="flex items-center gap-gutter-xs">
                {[10, 15, 30].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setPreorderQty(qty)}
                    className={`min-h-[36px] px-gutter-sm rounded-DEFAULT font-mono text-mono-sm tabular-nums border ${
                      preorderQty === qty
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low text-on-surface border-outline-variant'
                    }`}
                  >
                    {qty} tabs
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-b border-outline-variant py-gutter-sm">
              <span className="font-body text-body-md text-on-surface-variant">
                Estimated Total ({preorderQty} tabs{seniorDiscount ? ', -20% estimate' : ''})
              </span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                ₱
                {(
                  (seniorDiscount ? modalItem.basePrice * 0.8 : modalItem.basePrice) * preorderQty
                ).toFixed(2)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleConfirmPreorder}
              className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change ease-state-change"
            >
              Confirm Pre-Order
            </button>
          </div>
        </div>
      )}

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
