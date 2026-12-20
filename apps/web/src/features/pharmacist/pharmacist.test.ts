import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_STATE } from '../../store/seedData';
import { sendCustomerMessage } from '../../store/domain/chat';
import { rejectResetaOrder } from '../../store/domain/orders';
import { publishStock, updateStockCount } from '../../store/domain/stock';
import { BOTICA_ID, TRENDING_PNDF_MEDICINES } from './constants';
import {
  findMatchingBoticaStock,
  getDefaultExpiryDate,
  getFastMoverRank,
  predictAssignedStockCode,
} from './utils';

const cloneInitialState = () => structuredClone(INITIAL_STATE);

test('publishStock assigns next STK-XXXX code, persists FEFO metadata, and attaches reminder', () => {
  const initial = cloneInitialState();
  const expectedCode = predictAssignedStockCode(
    initial.stockItems,
    'Cetirizine 10mg',
    BOTICA_ID
  );

  const next = publishStock(initial, {
    medName: 'Cetirizine 10mg',
    genericName: 'Cetirizine',
    brandName: 'Alnix',
    dosageForm: 'Tablet',
    packagingUnit: 'Per Tab/Cap',
    rxRequired: false,
    stockCount: 60,
    unitPrice: 4.5,
    reorderThreshold: 20,
    expiryDate: '2028-01-15',
    batchNumber: 'BN-9901',
    dosage: '1 tablet once daily at bedtime',
    attachToReminders: true,
    photoUrl: 'data:image/jpeg;base64,demo',
  });

  const created = next.stockItems.find((s) => s.stockCode === expectedCode);
  assert.ok(created, 'Expected new stock item with predicted STK-XXXX code');
  assert.equal(created.brandName, 'Alnix');
  assert.equal(created.dosageForm, 'Tablet');
  assert.equal(created.packagingUnit, 'Per Tab/Cap');
  assert.equal(created.rxRequired, false);
  assert.equal(created.reorderThreshold, 20);
  assert.equal(created.expiryDate, '2028-01-15');
  assert.equal(created.batchNumber, 'BN-9901');
  assert.equal(created.photoUrl, 'data:image/jpeg;base64,demo');
  assert.equal(created.status, 'confirmed');
  assert.ok(
    next.reminders.some((r) => r.medName.toLowerCase().includes('cetirizine')),
    'Expected dosage to be attached to reminders'
  );

  const existing = initial.stockItems.find((s) => s.boticaId === BOTICA_ID)!;
  const updated = publishStock(next, {
    medName: existing.medName,
    stockCount: 55,
    unitPrice: existing.basePrice,
    dosage: existing.dosageNote,
    attachToReminders: false,
  });
  const afterUpdate = updated.stockItems.find((s) => s.id === existing.id);
  assert.equal(afterUpdate?.stockCode, existing.stockCode);
  assert.equal(afterUpdate?.stockCount, 55);
});

test('updateStockCount clamps at 0 and flips status across reorderThreshold', () => {
  const initial = cloneInitialState();
  const target = initial.stockItems.find((s) => s.boticaId === BOTICA_ID)!;
  const threshold = target.reorderThreshold ?? 15;

  const droppedLow = updateStockCount(initial, target.id, -(target.stockCount - threshold));
  const lowItem = droppedLow.stockItems.find((s) => s.id === target.id)!;
  assert.equal(lowItem.stockCount, threshold);
  assert.equal(lowItem.status, 'low');
  assert.equal(lowItem.statusLabel, 'Updated just now');

  const clamped = updateStockCount(droppedLow, target.id, -999);
  const zeroItem = clamped.stockItems.find((s) => s.id === target.id)!;
  assert.equal(zeroItem.stockCount, 0);
  assert.equal(zeroItem.status, 'low');

  const restocked = updateStockCount(clamped, target.id, threshold + 5);
  const okItem = restocked.stockItems.find((s) => s.id === target.id)!;
  assert.equal(okItem.stockCount, threshold + 5);
  assert.equal(okItem.status, 'confirmed');
});

test('rejectResetaOrder sets rejected status, removes queued rider ticket, and notifies customer chat', () => {
  const initial = cloneInitialState();
  const order = initial.resetaOrders[0];
  const reason = 'PDEA S-2 Controlled (Excluded — FDA Adv. 2019-154)';

  const withQueuedTicket = {
    ...initial,
    driverQueue: [
      {
        id: `q-${order.id}`,
        orderNumber: `Order ${order.orderNumber}`,
        routeLabel: 'Botica San Jose → Valencia',
        medSummary: order.medSummary,
        patientName: order.patientName,
        pickupPin: order.pickupPin,
        totalPrice: order.totalPrice,
        accepted: false,
      },
      ...initial.driverQueue,
    ],
  };

  const rejected = rejectResetaOrder(withQueuedTicket, order.id, reason);
  const updatedOrder = rejected.resetaOrders.find((o) => o.id === order.id)!;

  assert.equal(updatedOrder.rxStatus, 'rejected');
  assert.equal(updatedOrder.rejectionReason, reason);
  assert.equal(
    rejected.driverQueue.some((q) => q.orderNumber.includes(order.orderNumber)),
    false
  );

  const thread = rejected.customerChats[order.customerId] ?? [];
  const lastMsg = thread[thread.length - 1];
  assert.ok(lastMsg);
  assert.equal(lastMsg.sender, 'pharmacist');
  assert.ok(lastMsg.text.includes(reason));
});

test('sendCustomerMessage isolates CUST-1002 and mirrors CUST-1001 to pharmaMessages', () => {
  const initial = cloneInitialState();
  const initialPharmaLen = initial.pharmaMessages.length;

  const afterOther = sendCustomerMessage(initial, 'CUST-1002', 'pharmacist', 'Yes, in stock.');
  assert.equal(afterOther.pharmaMessages.length, initialPharmaLen);
  assert.equal(
    afterOther.customerChats['CUST-1002']?.at(-1)?.text,
    'Yes, in stock.'
  );

  const afterPrimary = sendCustomerMessage(
    afterOther,
    'CUST-1001',
    'pharmacist',
    'Bring original reseta.'
  );
  assert.equal(afterPrimary.pharmaMessages.length, initialPharmaLen + 1);
  assert.equal(afterPrimary.pharmaMessages.at(-1)?.text, 'Bring original reseta.');
  assert.equal(
    afterPrimary.customerChats['CUST-1001']?.at(-1)?.text,
    'Bring original reseta.'
  );
});

test('pharmacist utils match PNDF fast-movers, live stock, stock codes, and expiry date', () => {
  const initial = cloneInitialState();
  const boticaStock = initial.stockItems.filter((s) => s.boticaId === BOTICA_ID);

  const amlodipine = boticaStock.find((s) => s.medName.toLowerCase().includes('amlodipine'))!;
  assert.equal(getFastMoverRank(amlodipine), 2);
  assert.equal(
    getFastMoverRank({ ...amlodipine, medName: 'Obscure Compound XYZ', genericName: 'XYZ' }),
    null
  );

  const pndfMetformin = TRENDING_PNDF_MEDICINES.find((m) => m.genericName.includes('Metformin'))!;
  const matched = findMatchingBoticaStock(pndfMetformin, boticaStock);
  assert.ok(matched);
  assert.ok(matched.medName.toLowerCase().includes('metformin'));

  const expiry = getDefaultExpiryDate();
  assert.match(expiry, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(new Date(expiry).getTime() > Date.now());
});
