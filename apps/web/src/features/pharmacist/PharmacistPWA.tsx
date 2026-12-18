import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ResetaOrder, useMedisina } from '../../store/medisinaStore';
import {
  ActiveCustomerChat,
  AddStockModal,
  BOTICA_ID,
  CustomerChatModal,
  DemandGuideModal,
  InventoryPanel,
  OrdersPanel,
  PharmacistHeader,
  PharmacistTab,
  PrescriptionPreviewModal,
  PrescriptionsPanel,
  TrendingMedicine,
} from './index';

/** Pharmacist PWA workspace orchestrating Inventory, Orders, Prescriptions, and customer modals. */
export const PharmacistPWA: React.FC = () => {
  const {
    stockItems,
    pings,
    resetaOrders,
    customerChats,
    publishStock,
    updateStockCount,
    respondToPing,
    verifyResetaOrder,
    rejectResetaOrder,
    sendCustomerMessage,
  } = useMedisina();

  const [activeTab, setActiveTab] = useState<PharmacistTab>('inventory');
  const [smsFallbackActive, setSmsFallbackActive] = useState(false);
  const [inventoryQuery, setInventoryQuery] = useState('');
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [isDemandGuideOpen, setIsDemandGuideOpen] = useState(false);
  const [addStockInitialMedicine, setAddStockInitialMedicine] =
    useState<TrendingMedicine | null>(null);
  const [expandedOrderIds, setExpandedOrderIds] = useState<string[]>([]);
  const [zoomedOrder, setZoomedOrder] = useState<ResetaOrder | null>(null);
  const [activeChatCustomer, setActiveChatCustomer] = useState<ActiveCustomerChat | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!zoomedOrder && !activeChatCustomer && !isAddStockOpen && !isDemandGuideOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (zoomedOrder) setZoomedOrder(null);
      else if (activeChatCustomer) setActiveChatCustomer(null);
      else if (isAddStockOpen) {
        setIsAddStockOpen(false);
        setAddStockInitialMedicine(null);
      } else if (isDemandGuideOpen) {
        setIsDemandGuideOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedOrder, activeChatCustomer, isAddStockOpen, isDemandGuideOpen]);

  const pendingOrdersCount = useMemo(
    () =>
      pings.filter((p) => p.status === 'pending').length +
      resetaOrders.filter((o) => o.rxStatus === 'needs_verification').length,
    [pings, resetaOrders]
  );

  const ownBoticaStock = useMemo(
    () => stockItems.filter((s) => s.boticaId === BOTICA_ID),
    [stockItems]
  );

  const boticaStock = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    if (!q) return ownBoticaStock;
    return ownBoticaStock.filter(
      (s) =>
        s.medName.toLowerCase().includes(q) ||
        s.stockCode.toLowerCase().includes(q) ||
        s.dosageNote.toLowerCase().includes(q) ||
        (s.brandName ?? '').toLowerCase().includes(q)
    );
  }, [ownBoticaStock, inventoryQuery]);

  const activeChatMessages = useMemo(
    () => (activeChatCustomer ? customerChats[activeChatCustomer.customerId] ?? [] : []),
    [activeChatCustomer, customerChats]
  );

  const handleToggleSmsFallback = useCallback(() => {
    setSmsFallbackActive((prev) => {
      const next = !prev;
      showToast(
        next ? 'SMS Fallback Active — replies routed via SMS' : 'SMS Ready — online sync active'
      );
      return next;
    });
  }, [showToast]);

  const toggleOrderExpanded = useCallback((orderId: string) => {
    setExpandedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  }, []);

  const handleViewRxInPrescriptions = useCallback((orderId: string) => {
    setActiveTab('prescriptions');
    setExpandedOrderIds((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));
  }, []);

  const handleRestockFromGuide = useCallback((medicine: TrendingMedicine) => {
    setIsDemandGuideOpen(false);
    setAddStockInitialMedicine(medicine);
    setIsAddStockOpen(true);
  }, []);

  return (
    <section
      aria-label="Pharmacist PWA"
      className="relative flex flex-col bg-surface border border-outline-variant rounded-lg overflow-hidden min-h-[760px]"
    >
      <PharmacistHeader
        smsFallbackActive={smsFallbackActive}
        onToggleSmsFallback={handleToggleSmsFallback}
      />

      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-16">
        <div>
          <div
            role="tablist"
            aria-label="Pharmacist tasks"
            className="grid grid-cols-3 gap-gutter-xs p-gutter-xs bg-surface-container rounded-md border border-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'inventory'}
              onClick={() => setActiveTab('inventory')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'inventory'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Inventory
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'orders'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Orders ({pendingOrdersCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'prescriptions'}
              onClick={() => setActiveTab('prescriptions')}
              className={`min-h-[44px] px-gutter-sm rounded-DEFAULT font-label text-label-sm whitespace-nowrap transition-colors duration-state-change ease-state-change ${
                activeTab === 'prescriptions'
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Prescriptions
            </button>
          </div>

          {activeTab === 'inventory' && (
            <InventoryPanel
              items={boticaStock}
              searchQuery={inventoryQuery}
              onSearchChange={setInventoryQuery}
              onOpenAddStock={() => {
                setAddStockInitialMedicine(null);
                setIsAddStockOpen(true);
              }}
              onOpenDemandGuide={() => setIsDemandGuideOpen(true)}
              onAdjustCount={updateStockCount}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersPanel
              preOrders={resetaOrders}
              stockRequests={pings}
              smsFallbackActive={smsFallbackActive}
              onRespondToPing={respondToPing}
              onOpenChat={setActiveChatCustomer}
              onViewPrescription={handleViewRxInPrescriptions}
              onNotify={showToast}
            />
          )}

          {activeTab === 'prescriptions' && (
            <PrescriptionsPanel
              orders={resetaOrders}
              expandedOrderIds={expandedOrderIds}
              onToggleExpand={toggleOrderExpanded}
              onVerifyOrder={verifyResetaOrder}
              onRejectOrder={rejectResetaOrder}
              onZoomOrder={setZoomedOrder}
              onOpenChat={setActiveChatCustomer}
              onNotify={showToast}
            />
          )}
        </div>
      </div>

      {isDemandGuideOpen && (
        <DemandGuideModal
          boticaStock={ownBoticaStock}
          onRestockMedicine={handleRestockFromGuide}
          onClose={() => setIsDemandGuideOpen(false)}
        />
      )}

      {isAddStockOpen && (
        <AddStockModal
          stockItems={stockItems}
          initialMedicine={addStockInitialMedicine}
          onClose={() => {
            setIsAddStockOpen(false);
            setAddStockInitialMedicine(null);
          }}
          onPublish={publishStock}
          onNotify={showToast}
        />
      )}

      {activeChatCustomer && (
        <CustomerChatModal
          customer={activeChatCustomer}
          messages={activeChatMessages}
          onSendMessage={(customerId, text) =>
            sendCustomerMessage(customerId, 'pharmacist', text)
          }
          onClose={() => setActiveChatCustomer(null)}
        />
      )}

      {zoomedOrder && (
        <PrescriptionPreviewModal order={zoomedOrder} onClose={() => setZoomedOrder(null)} />
      )}

      {toastMsg && (
        <div
          role="status"
          className="absolute bottom-4 left-4 right-4 z-50 bg-inverse-surface text-inverse-on-surface px-gutter-lg py-gutter-md rounded-md font-label text-label-sm text-center shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </section>
  );
};
