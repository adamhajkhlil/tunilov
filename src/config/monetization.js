/**
 * TUNILOV owner-approved Tunisia-first monetization policy.
 * Conversion is fixed: 1,000 T Coins = 1 TND.
 * Payment and payout operations remain disabled pending legal/provider approval.
 */
export const MAX_DAILY_REWARDED_ADS = 10;

export const monetizationPolicy = Object.freeze({
  market: 'TN',
  supportedCountries: Object.freeze(['TN']),
  currency: 'TND',
  creditsPerTnd: 1000,
  topUpPlatformFeeRate: 0.10,
  providerWithdrawalCommissionRate: 0.20,
  minimumProviderWithdrawal: 100,
  payoutProviderFees: 'pass-through-at-actual-confirmed-cost',
  internationalPaymentsEnabled: false,
  domesticCardTopUpsEnabled: false,
  d17TopUpsEnabled: false,
  paymentsEnabled: false,
  withdrawalsEnabled: false,
  creditPackages: Object.freeze([
    { packageTnd: 10, credits: 10000 },
    { packageTnd: 25, credits: 25000 },
    { packageTnd: 50, credits: 50000 },
    { packageTnd: 100, credits: 100000 },
    { packageTnd: 200, credits: 200000 },
    { packageTnd: 500, credits: 500000 },
    { packageTnd: 1000, credits: 1000000 }
  ])
});

export function calculateTopUp(packageTnd) {
  const fee = Math.round(packageTnd * monetizationPolicy.topUpPlatformFeeRate * 100) / 100;
  const pack = monetizationPolicy.creditPackages.find(item => item.packageTnd === packageTnd);
  if (!pack) throw new Error('Unsupported TUNILOV credit package.');
  return Object.freeze({ packageTnd, platformFeeTnd: fee, customerPaysTnd: packageTnd + fee, credits: pack.credits });
}

export function calculateProviderWithdrawal(grossTnd, actualPayoutFeeTnd = 0) {
  if (!Number.isFinite(grossTnd) || grossTnd < monetizationPolicy.minimumProviderWithdrawal) {
    throw new Error('The minimum withdrawal is 100 TND.');
  }
  if (!Number.isFinite(actualPayoutFeeTnd) || actualPayoutFeeTnd < 0) {
    throw new Error('The confirmed payout fee must be a non-negative amount.');
  }
  const commission = Math.round(grossTnd * monetizationPolicy.providerWithdrawalCommissionRate * 100) / 100;
  return Object.freeze({
    grossTnd,
    platformCommissionTnd: commission,
    payoutProviderFeeTnd: actualPayoutFeeTnd,
    providerReceivesTnd: Math.max(0, Math.round((grossTnd - commission - actualPayoutFeeTnd) * 100) / 100)
  });
}
