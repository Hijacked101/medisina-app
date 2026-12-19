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
