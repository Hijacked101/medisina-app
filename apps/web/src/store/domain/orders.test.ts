import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_STATE } from '../seedData';
import {
  acceptQueueTicket,
  activateQueueTicket,
  advanceDeliveryStep,
  confirmDelivery,
  declineQueueTicket,
  rejectResetaOrder,
  verifyResetaOrder,
  withdrawAcceptedTicket,
  withdrawActiveRun,
} from './orders';

const cloneInitialState = () => structuredClone(INITIAL_STATE);

test('a prescription-pending order cannot enter or complete a delivery', () => {
  const initial = cloneInitialState();
  const order = initial.resetaOrders[0];
  const state = { ...initial, activeOrderId: order.id };

  const advanced = advanceDeliveryStep(state);
  const unverifiedDeliveryAttempt = confirmDelivery(advanced, order.id, order.pickupPin);

  assert.equal(advanced.resetaOrders[0].deliveryStep, order.deliveryStep);
  assert.equal(unverifiedDeliveryAttempt.ok, false);
  assert.equal(
    unverifiedDeliveryAttempt.state.resetaOrders[0].deliveryStep,
    order.deliveryStep
  );
});

test('pharmacist verification unlocks dispatch and driver PIN completion', () => {
  let state = cloneInitialState();
  const order = state.resetaOrders[0];

  state = verifyResetaOrder(state, order.id);
  assert.equal(state.resetaOrders.find((item) => item.id === order.id)?.rxStatus, 'verified');

  const ticket = state.driverQueue.find((item) => item.orderNumber.endsWith(order.orderNumber));
  assert.ok(ticket);
  const beforeAcceptance = activateQueueTicket(state, ticket.id);
  assert.equal(beforeAcceptance.activeOrderId, state.activeOrderId);

  state = acceptQueueTicket(state, ticket.id);
  state = activateQueueTicket(state, ticket.id);
  assert.equal(state.activeOrderId, order.id);
  assert.equal(state.resetaOrders.find((item) => item.id === order.id)?.deliveryStep, 1);

  state = advanceDeliveryStep(state);
  state = advanceDeliveryStep(state);
  assert.equal(state.resetaOrders.find((item) => item.id === order.id)?.deliveryStep, 3);

  const invalid = confirmDelivery(state, order.id, '12x4');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.state.resetaOrders.find((item) => item.id === order.id)?.deliveryStep, 3);

  const delivered = confirmDelivery(state, order.id, order.pickupPin);
  assert.equal(delivered.ok, true);
  assert.equal(delivered.state.resetaOrders.find((item) => item.id === order.id)?.deliveryStep, 4);
});

test('a rejected prescription cannot be reverified or offered to a driver', () => {
  const initial = cloneInitialState();
  const order = initial.resetaOrders[0];
  const rejected = rejectResetaOrder(initial, order.id, 'Prescription needs a clearer copy.');
  const retried = verifyResetaOrder(rejected, order.id);

  assert.equal(retried.resetaOrders.find((item) => item.id === order.id)?.rxStatus, 'rejected');
  assert.equal(retried.driverQueue.some((ticket) => ticket.orderNumber.endsWith(order.orderNumber)), false);
});

test('an accepted queue ticket cannot be declined before it becomes an active delivery', () => {
  const initial = cloneInitialState();
  const ticket = initial.driverQueue[0];
  const accepted = acceptQueueTicket(initial, ticket.id);
  const declined = declineQueueTicket(accepted, ticket.id);

  assert.equal(declined.driverQueue.find((item) => item.id === ticket.id)?.accepted, true);
});

test('starting two queue tickets preserves both active runs', () => {
  let state = cloneInitialState();
  const [firstTicket, secondTicket] = state.driverQueue;

  state = acceptQueueTicket(state, firstTicket.id);
  state = activateQueueTicket(state, firstTicket.id);
  state = acceptQueueTicket(state, secondTicket.id);
  state = activateQueueTicket(state, secondTicket.id);

  assert.equal(state.activeOrderIds.length, 2);
  assert.equal(state.activeOrderId, state.activeOrderIds[1]);
  assert.equal(new Set(state.activeOrderIds).size, 2);
});

test('completing one run removes only that run from active run state', () => {
  let state = cloneInitialState();
  const [firstTicket, secondTicket] = state.driverQueue;

  state = acceptQueueTicket(state, firstTicket.id);
  state = activateQueueTicket(state, firstTicket.id);
  state = acceptQueueTicket(state, secondTicket.id);
  state = activateQueueTicket(state, secondTicket.id);

  const completedId = state.activeOrderId;
  const activeOrder = state.resetaOrders.find((order) => order.id === completedId);
  assert.ok(activeOrder);
  state = {
    ...state,
    activeOrderId: completedId,
    resetaOrders: state.resetaOrders.map((order) =>
      order.id === completedId ? { ...order, deliveryStep: 3, rxStatus: 'verified' } : order
    ),
  };

  const delivered = confirmDelivery(state, completedId, state.resetaOrders.find((order) => order.id === completedId)!.pickupPin);

  assert.equal(delivered.ok, true);
  assert.equal(delivered.state.activeOrderIds.length, 1);
  assert.notEqual(delivered.state.activeOrderIds.includes(completedId), true);
});

test('activating a queue ticket creates an order-scoped initial rider message', () => {
  let state = cloneInitialState();
  const ticket = state.driverQueue[0];

  state = acceptQueueTicket(state, ticket.id);
  state = activateQueueTicket(state, ticket.id);

  const activeOrderId = state.activeOrderId;
  const initialMessage = state.driverMessages.find((message) => message.orderId === activeOrderId);

  assert.ok(initialMessage);
  assert.equal(initialMessage.sender, 'driver');
  assert.match(initialMessage.text, /Pickup accepted/);
});

test('withdrawing an accepted pickup makes it available again', () => {
  let state = cloneInitialState();
  const ticket = state.driverQueue[0];
  state = acceptQueueTicket(state, ticket.id);

  state = withdrawAcceptedTicket(state, ticket.id);

  assert.equal(state.driverQueue.find((candidate) => candidate.id === ticket.id)?.accepted, false);
});

test('withdrawing an unpicked active run returns it to queue without replacing other runs', () => {
  let state = cloneInitialState();
  const [firstTicket, secondTicket] = state.driverQueue;
  state = acceptQueueTicket(state, firstTicket.id);
  state = activateQueueTicket(state, firstTicket.id);
  state = acceptQueueTicket(state, secondTicket.id);
  state = activateQueueTicket(state, secondTicket.id);
  const withdrawingOrderId = state.activeOrderIds[0];
  const remainingOrderId = state.activeOrderIds[1];

  state = withdrawActiveRun(state, withdrawingOrderId);

  assert.deepEqual(state.activeOrderIds, [remainingOrderId]);
  assert.equal(state.activeOrderId, remainingOrderId);
  assert.equal(
    state.driverQueue.find((ticket) => ticket.id === `q-${withdrawingOrderId}`)?.accepted,
    false
  );
});

test('a run cannot be withdrawn after pickup has been confirmed', () => {
  let state = cloneInitialState();
  const ticket = state.driverQueue[0];
  state = acceptQueueTicket(state, ticket.id);
  state = activateQueueTicket(state, ticket.id);
  const orderId = state.activeOrderId;
  state = {
    ...state,
    resetaOrders: state.resetaOrders.map((order) =>
      order.id === orderId ? { ...order, deliveryStep: 2 } : order
    ),
  };

  const afterAttempt = withdrawActiveRun(state, orderId);

  assert.equal(afterAttempt, state);
});
