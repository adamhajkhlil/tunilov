/**
 * TUNILOV Live virtual gift catalogue.
 * Values are viewer spend; 1,000 Tuni Coins = 1 TND.
 * Artwork is intentionally not bundled yet; add individual approved assets when supplied.
 */
export const TUNI_COINS_PER_TND = 1000;

export const liveGifts = Object.freeze([
  { id: 'kitsune', name: 'Kitsune', coins: 500, valueTnd: 0.5, tier: 'entry' },
  { id: 'centaur', name: 'Centaur', coins: 1000, valueTnd: 1, tier: 'common' },
  { id: 'pegasus', name: 'Pegasus', coins: 2000, valueTnd: 2, tier: 'common' },
  { id: 'phoenix', name: 'Phoenix', coins: 5000, valueTnd: 5, tier: 'uncommon' },
  { id: 'griffin', name: 'Griffin', coins: 10000, valueTnd: 10, tier: 'uncommon' },
  { id: 'minotaur', name: 'Minotaur', coins: 20000, valueTnd: 20, tier: 'rare' },
  { id: 'kraken', name: 'Kraken', coins: 50000, valueTnd: 50, tier: 'epic' },
  { id: 'hydra', name: 'Hydra', coins: 100000, valueTnd: 100, tier: 'legendary' },
  { id: 'unicorn', name: 'Unicorn', coins: 200000, valueTnd: 200, tier: 'mythic' },
  { id: 'dragon', name: 'Dragon', coins: 500000, valueTnd: 500, tier: 'ultimate' }
]);

export function getLiveGift(id) {
  return liveGifts.find(gift => gift.id === id) || null;
}
