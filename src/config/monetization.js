/**
 * Approved TUNILOV monetization policy.
 *
 * This is configuration only: no payment collection, credit issuance, wallet
 * ledger, or provider payout is enabled by this file. Those flows must be
 * implemented server-side and connected to a verified payment provider.
 */
export const MAX_DAILY_REWARDED_ADS = 10;

export const monetizationPolicy = Object.freeze({
  currency: 'TND',
  topUpPlatformFeeRate: 0.10,
  providerWithdrawalCommissionRate: 0.20,
  minimumProviderWithdrawal: 100,
  payoutProviderFees: 'pass-through-at-actual-confirmed-cost',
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
    throw new Error('The minimum provider withdrawal is 100 TND.');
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
