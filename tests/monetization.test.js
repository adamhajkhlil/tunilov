import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTopUp, calculateProviderWithdrawal, monetizationPolicy, MAX_DAILY_REWARDED_ADS } from '../src/config/monetization.js';
import { liveGifts, TUNI_COINS_PER_TND, getLiveGift } from '../src/config/liveGifts.js';

test('provider integrations remain disabled until credentials and providers are configured', () => {
  assert.equal(monetizationPolicy.paymentsEnabled, false);
  assert.equal(monetizationPolicy.withdrawalsEnabled, false);
});

test('all published credit packages calculate the approved 5% buyer fee', () => {
  for (const item of monetizationPolicy.creditPackages) {
    const result = calculateTopUp(item.packageTnd);
    assert.equal(result.platformFeeTnd, Math.round(item.packageTnd * 5) / 100);
    assert.equal(result.customerPaysTnd, item.packageTnd + result.platformFeeTnd);
    assert.equal(result.credits, item.credits);
  }
  assert.throws(() => calculateTopUp(15), /Unsupported/);
});

test('creator withdrawals enforce the 20 TND minimum and 10% commission', () => {
  assert.throws(() => calculateProviderWithdrawal(19.99), /minimum/);
  assert.deepEqual(calculateProviderWithdrawal(20, 0), {
    grossTnd: 20, platformCommissionTnd: 2, payoutProviderFeeTnd: 0, providerReceivesTnd: 18
  });
  assert.deepEqual(calculateProviderWithdrawal(100, 1.25), {
    grossTnd: 100, platformCommissionTnd: 10, payoutProviderFeeTnd: 1.25, providerReceivesTnd: 88.75
  });
  assert.throws(() => calculateProviderWithdrawal(20, -1), /non-negative/);
});

test('mythical gift catalogue has ten unique, consistently valued entries', () => {
  assert.equal(liveGifts.length, 10);
  assert.equal(new Set(liveGifts.map(gift => gift.id)).size, 10);
  for (const gift of liveGifts) {
    assert.ok(gift.id && gift.name);
    assert.equal(gift.valueTnd, gift.coins / TUNI_COINS_PER_TND);
    assert.equal(getLiveGift(gift.id), gift);
  }
  assert.equal(getLiveGift('not-a-gift'), null);
});

test('daily verified rewarded-ad cap is ten', () => {
  assert.equal(MAX_DAILY_REWARDED_ADS, 10);
});
