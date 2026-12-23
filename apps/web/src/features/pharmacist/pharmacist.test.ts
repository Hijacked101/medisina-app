import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeStockItems } from '../../store/fixtures';
import { TRENDING_PNDF_MEDICINES } from './constants';
import { findMatchingBoticaStock, getDefaultExpiryDate, getFastMoverRank } from './utils';

// Domain write paths (publish, verify, chat) moved server-side with the
// backend-only store (ADR-0010); these tests cover the pure display utils.

test('pharmacist utils match PNDF fast-movers, live stock, and expiry date', () => {
  const stockItems = makeStockItems();
  const boticaStock = stockItems.filter((s) => s.boticaId === 'botica-san-jose');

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
