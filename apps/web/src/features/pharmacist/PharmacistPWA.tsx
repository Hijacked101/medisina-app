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
import { SalesPanel } from './SalesPanel';
import { PharmacistProfilePanel } from './PharmacistProfilePanel';
import { BottomNavigation } from '../shared/BottomNavigation';

type OrdersView = 'orders' | 'prescriptions';

/** Pharmacist PWA workspace for order review, inventory, sales, and profile. */
export const PharmacistPWA: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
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

  const [activeTab, setActiveTab] = useState<PharmacistTab>('orders');
  const [ordersView, setOrdersView] = useState<OrdersView>('orders');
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

  const toggleOrderExpanded = useCallback((orderId: string) => {
    setExpandedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  }, []);

  const handleViewRxInPrescriptions = useCallback((orderId: string) => {
    setActiveTab('orders');
    setOrdersView('prescriptions');
    setExpandedOrderIds((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));
  }, []);

  const handleToggleSmsFallback = useCallback(() => {
    setSmsFallbackActive((prev) => {
      const next = !prev;
      showToast(
        next ? 'SMS Fallback Active — replies routed via SMS' : 'SMS Ready — online sync active'
      );
      return next;
    });
  }, [showToast]);

  const handleRestockFromGuide = useCallback((medicine: TrendingMedicine) => {
    setIsDemandGuideOpen(false);
    setAddStockInitialMedicine(medicine);
    setIsAddStockOpen(true);
  }, []);

  return (
    <section
      aria-label="Pharmacist PWA"
      className="relative flex min-h-[calc(100vh-9rem)] flex-col bg-surface sm:rounded-lg sm:border sm:border-outline-variant"
    >
      <PharmacistHeader
        smsFallbackActive={smsFallbackActive}
        onToggleSmsFallback={handleToggleSmsFallback}
      />

      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-24">
        <div>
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
            <>
              <div role="tablist" aria-label="Order work" className="grid grid-cols-2 gap-gutter-xs rounded-md border border-outline-variant bg-surface-container p-gutter-xs">
                {([
                  ['orders', `Orders (${pendingOrdersCount})`],
                  ['prescriptions', 'Prescription review'],
                ] as const).map(([view, label]) => (
                  <button key={view} type="button" role="tab" aria-selected={ordersView === view} onClick={() => setOrdersView(view)} className={`min-h-[44px] rounded-DEFAULT px-gutter-sm font-label text-label-sm ${ordersView === view ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {ordersView === 'orders' ? (
            <OrdersPanel
              preOrders={resetaOrders}
              stockRequests={pings}
              smsFallbackActive={smsFallbackActive}
              onRespondToPing={respondToPing}
              onOpenChat={setActiveChatCustomer}
              onViewPrescription={handleViewRxInPrescriptions}
              onNotify={showToast}
            />
              ) : (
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
            </>
          )}

          {activeTab === 'sales' && <SalesPanel orders={resetaOrders} />}
          {activeTab === 'profile' && <PharmacistProfilePanel onLogout={onLogout} />}
        </div>
      </div>

      <BottomNavigation
        ariaLabel="Pharmacist navigation"
        activeId={activeTab}
        items={[
          { id: 'orders', label: 'Orders', icon: 'receipt_long', badge: pendingOrdersCount },
          { id: 'inventory', label: 'Inventory', icon: 'inventory_2' },
          { id: 'sales', label: 'Sales', icon: 'point_of_sale' },
          { id: 'profile', label: 'Profile', icon: 'person' },
        ]}
        onSelect={setActiveTab}
      />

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
