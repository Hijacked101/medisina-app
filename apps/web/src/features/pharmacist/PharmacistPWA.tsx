import React, { useMemo, useState } from 'react';
import { useMedisina } from '../../store/medisinaStore';

type PharmaTab = 'stock' | 'pings' | 'reseta';

const OCR_PRESETS = [
  {
    name: 'Amlodipine Besylate 5mg',
    count: 42,
    price: '6.50',
    dosage: '1 tablet once daily at 8:00 PM',
  },
  {
    name: 'Losartan Potassium 50mg',
    count: 60,
    price: '8.00',
    dosage: '1 tablet every morning after breakfast',
  },
  {
    name: 'Metformin HCl 500mg',
    count: 90,
    price: '5.50',
    dosage: '1 tablet after dinner at 7:30 PM',
  },
  {
    name: 'Amoxicillin 500mg',
    count: 21,
    price: '12.50',
    dosage: '1 capsule every 8 hours for 7 days',
  },
];

export const PharmacistPWA: React.FC = () => {
  const {
    avgPingReply,
    pings,
    resetaOrders,
    pharmaMessages,
    publishStock,
    respondToPing,
    verifyResetaOrder,
    sendPharmaMessage,
  } = useMedisina();

  const [activeTab, setActiveTab] = useState<PharmaTab>('stock');
  const [presetIdx, setPresetIdx] = useState(0);
  const [snapStatus, setSnapStatus] = useState('OCR ready · 11s elapsed');
  const [medName, setMedName] = useState(OCR_PRESETS[0].name);
  const [stockCount, setStockCount] = useState<string>(String(OCR_PRESETS[0].count));
  const [unitPrice, setUnitPrice] = useState<string>(OCR_PRESETS[0].price);
  const [dosage, setDosage] = useState<string>(OCR_PRESETS[0].dosage);
  const [attachReminders, setAttachReminders] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const pendingPingsCount = useMemo(
    () => pings.filter((p) => p.status === 'pending').length,
    [pings]
  );

  const pendingResetaCount = useMemo(
    () => resetaOrders.filter((o) => o.rxStatus === 'needs_verification').length + 1,
    [resetaOrders]
  );

  const handleCameraSnap = () => {
    const nextIdx = (presetIdx + 1) % OCR_PRESETS.length;
    const preset = OCR_PRESETS[nextIdx];
    setPresetIdx(nextIdx);
    setMedName(preset.name);
    setStockCount(String(preset.count));
    setUnitPrice(preset.price);
    setDosage(preset.dosage);
    setSnapStatus('New photo captured · OCR matched');
    showToast(`Packaging photo captured: ${preset.name}`);
  };

  const handlePublishStock = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCount = Math.max(1, Number.parseInt(stockCount, 10) || 42);
    const parsedPrice = Math.max(0.5, Number.parseFloat(unitPrice) || 6.5);
    publishStock({
      medName,
      stockCount: parsedCount,
      unitPrice: parsedPrice,
      dosage,
      attachToReminders: attachReminders,
    });
    showToast(`${medName} published ("Confirmed just now")`);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendPharmaMessage('pharmacist', chatInput);
    setChatInput('');
  };

  return (
    <section
      aria-label="Pharmacist PWA"
      className="relative flex flex-col bg-surface border border-outline-variant rounded-lg overflow-hidden min-h-[760px]"
    >
      {/* Sticky Botica Header */}
      <header className="sticky top-0 z-10 bg-surface-container-lowest border-b border-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-9 h-9 rounded-md bg-secondary text-on-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              medication
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-headline text-title-md text-on-surface truncate">
              Botica San Jose
            </h2>
            <p className="font-mono text-mono-sm text-on-surface-variant truncate">
              FDA LTO-RX-10248
            </p>
          </div>
        </div>
        <span
          role="status"
          className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-DEFAULT bg-success-container text-on-success-container font-label text-label-sm whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
            sms
          </span>
          <span>SMS Ready</span>
        </span>
      </header>

      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-16">
        {/* Operational Status-Strip */}
        <section aria-label="Botica live metrics" className="grid grid-cols-2 gap-gutter-sm">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <p className="font-label text-label-sm text-on-surface-variant">Avg Ping Reply</p>
            <p className="font-mono text-headline-md text-secondary tabular-nums">
              {avgPingReply}
            </p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
            <p className="font-label text-label-sm text-on-surface-variant">Pending Pre-Orders</p>
            <p className="font-mono text-headline-md text-primary tabular-nums">
              {pendingResetaCount} Active
            </p>
          </div>
        </section>

        {/* Segmented Tabs */}
        <div>
          <div
            role="tablist"
            aria-label="Pharmacist tasks"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs bg-surface-container rounded-md border border-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stock'}
              onClick={() => setActiveTab('stock')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'stock'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Pic-to-Stock
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pings'}
              onClick={() => setActiveTab('pings')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'pings'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Pings ({pendingPingsCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reseta'}
              onClick={() => setActiveTab('reseta')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'reseta'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Reseta &amp; Chat
            </button>
          </div>

          {/* TAB 1: PICTURE-TO-STOCK (<15s FLOW) */}
          {activeTab === 'stock' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <h3 className="font-headline text-headline-md text-on-surface">
                      Picture-to-Stock
                    </h3>
                    <p className="font-body text-label-sm text-on-surface-variant">
                      Snap shelf box to publish stock &amp; dosage
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCameraSnap}
                    className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-secondary text-on-secondary font-label text-label-sm whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      photo_camera
                    </span>
                    <span>Snap</span>
                  </button>
                </div>

                {/* Captured Packaging Preview */}
                <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="w-12 h-12 rounded-DEFAULT bg-primary-container text-on-primary flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-headline-md"
                        aria-hidden="true"
                      >
                        inventory_2
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface">Box Photo Captured</p>
                      <p className="font-mono text-mono-sm text-secondary truncate">{snapStatus}</p>
                    </div>
                  </div>
                  <span
                    className="material-symbols-outlined text-title-md text-secondary shrink-0"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                </div>

                <form onSubmit={handlePublishStock} className="flex flex-col gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface">
                      Medicine Name &amp; Strength
                    </span>
                    <input
                      type="text"
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface">
                        Stock Count (Tabs)
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={stockCount}
                        onChange={(e) => setStockCount(e.target.value)}
                        className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface">
                        Unit Price (₱)
                      </span>
                      <input
                        type="text"
                        value={unitPrice}
                        onChange={(e) => setUnitPrice(e.target.value)}
                        className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface">
                      Recommended Dosage (for Reminders)
                    </span>
                    <input
                      type="text"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      className="w-full min-h-[48px] px-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface"
                    />
                  </label>

                  <label className="flex items-center gap-gutter-sm bg-surface-container-low rounded-DEFAULT p-gutter-sm cursor-pointer min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={attachReminders}
                      onChange={(e) => setAttachReminders(e.target.checked)}
                      className="rounded-sm text-primary focus:ring-primary w-4 h-4"
                    />
                    <span className="font-body text-body-md text-on-surface">
                      Attach dosage to patient&apos;s reminder queue
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change ease-state-change"
                  >
                    Publish to Live Stock
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2: INCOMING STOCK PINGS */}
          {activeTab === 'pings' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
              {pings.map((ping) => {
                const isResolved = ping.status !== 'pending';
                return (
                  <article
                    key={ping.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
                  >
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <h3 className="font-headline text-title-md text-on-surface">
                          {ping.medLabel}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {ping.patientLocation}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-DEFAULT tabular-nums whitespace-nowrap shrink-0 ${
                          ping.status === 'confirmed'
                            ? 'bg-success-container text-on-success-container'
                            : ping.status === 'passed'
                            ? 'bg-surface-container text-on-surface-variant'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {ping.status === 'confirmed'
                          ? 'Confirmed'
                          : ping.status === 'passed'
                          ? 'Passed'
                          : ping.timeAgo}
                      </span>
                    </header>

                    <footer className="grid grid-cols-2 gap-gutter-sm">
                      <button
                        type="button"
                        disabled={isResolved}
                        onClick={() => {
                          respondToPing(ping.id, 'confirmed');
                          showToast('Stock confirmed in <5m!');
                        }}
                        className="min-h-[48px] px-gutter-sm rounded-md bg-secondary text-on-secondary font-label text-label-lg disabled:opacity-60 whitespace-nowrap"
                      >
                        {ping.status === 'confirmed' ? 'Confirmed In Stock' : 'Confirm Stock'}
                      </button>
                      <button
                        type="button"
                        disabled={isResolved}
                        onClick={() => {
                          respondToPing(ping.id, 'passed');
                          showToast('Ping passed cleanly to next botica.');
                        }}
                        className="min-h-[48px] px-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-lg disabled:opacity-60 whitespace-nowrap"
                      >
                        {ping.status === 'passed' ? 'Passed to Next Botica' : 'Pass to Next'}
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}

          {/* TAB 3: RESETA PRE-SCREEN & CUSTOMER CHAT */}
          {activeTab === 'reseta' && (
            <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
              {resetaOrders.map((order) => {
                const isVerified = order.rxStatus === 'verified';
                return (
                  <article
                    key={order.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
                  >
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <h3 className="font-headline text-title-md text-on-surface">
                          Reseta {order.orderNumber}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {order.patientName} ·{' '}
                          {order.seniorDiscountApplied ? 'Senior 20%' : 'Regular'}
                        </p>
                      </div>
                      <span
                        className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-DEFAULT whitespace-nowrap shrink-0 ${
                          isVerified
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {isVerified ? 'Verified by RPh' : 'Needs Verification'}
                      </span>
                    </header>

                    <div className="bg-surface-container-low border border-outline-variant rounded-DEFAULT p-gutter-md">
                      <p className="font-label text-label-lg text-on-surface">{order.medSummary}</p>
                      <p className="font-body text-label-sm text-on-surface-variant">
                        {order.doctorInfo}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isVerified}
                      onClick={() => {
                        verifyResetaOrder(order.id);
                        showToast('Reseta verified & ready for rider pickup.');
                      }}
                      className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg disabled:opacity-65 hover:bg-primary-container transition-colors"
                    >
                      {isVerified
                        ? 'Verification Logged (RA 10173)'
                        : 'Log Pharmacist Verification'}
                    </button>
                  </article>
                );
              })}

              {/* Pharmacist-to-Customer Chat */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
                <h3 className="font-headline text-title-md text-on-surface">
                  Pharmacist-to-Customer Chat
                </h3>

                <div className="flex flex-col gap-gutter-xs max-h-[220px] overflow-y-auto pr-gutter-xs">
                  {pharmaMessages.map((msg) => {
                    const isSelf = msg.sender === 'pharmacist';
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

                <form onSubmit={handleSendReply} className="flex items-center gap-gutter-sm pt-gutter-xs">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Reply to caregiver..."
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
