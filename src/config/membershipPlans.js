/**
 * TUNILOV membership pricing and daily matching allowances.
 * Middle-tier prices retain the previously proposed amounts; all benefits remain
 * configuration until subscription billing and entitlement enforcement are implemented.
 */
export const membershipPlans = Object.freeze([
  { id: 'free', name: 'Free', monthlyPriceTnd: 0, dailyLikes: 10 },
  { id: 'bronze', name: 'Bronze', monthlyPriceTnd: 10, dailyLikes: 25 },
  { id: 'silver', name: 'Silver', monthlyPriceTnd: 9.9, dailyLikes: 45 },
  { id: 'gold', name: 'Gold', monthlyPriceTnd: 19.9, dailyLikes: 70 },
  { id: 'diamond', name: 'Diamond', monthlyPriceTnd: 100, dailyLikes: 100 }
]);
