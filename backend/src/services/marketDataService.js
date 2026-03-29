const { STOCKS } = require('../data/stocks');

/**
 * Deterministic PRNG so mock data is stable across runs.
 * @param {number} a
 */
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Simple string hash for seeding.
 * @param {string} str
 */
function hashStringToInt(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generate mock historical daily candles (close + volume) for the last N trading days.
 * Keeps weekends out to make charts look realistic.
 *
 * @param {string} symbol
 * @param {number} tradingDays
 * @returns {{ date: string, close: number, volume: number }[]}
 */
function generateMockHistory(symbol, tradingDays) {
  const seed = hashStringToInt(symbol);
  const rand = mulberry32(seed);

  // Symbol-specific base values.
  const basePrice = 120 + Math.floor(rand() * 2800); // ₹120..₹2920
  const baseVol = 1_200_000 + Math.floor(rand() * 8_000_000);

  /** @type {{ date: string, close: number, volume: number }[]} */
  const series = [];

  let price = basePrice;
  let dt = new Date();

  // Walk backwards in calendar days, collecting trading days only.
  while (series.length < tradingDays) {
    dt.setDate(dt.getDate() - 1);
    const day = dt.getDay();
    if (day === 0 || day === 6) continue; // skip Sun/Sat

    // Random walk with occasional trend bursts and volume spikes.
    const drift = (rand() - 0.48) * 0.02; // ~-0.96%..+1.04%
    const trendBurst = rand() < 0.08 ? (rand() - 0.45) * 0.06 : 0; // occasional larger move
    price = Math.max(20, price * (1 + drift + trendBurst));

    const volNoise = 0.6 + rand() * 1.2; // 0.6x..1.8x
    const spike = rand() < 0.1 ? 1.5 + rand() * 2.2 : 1; // 1.5x..3.7x sometimes
    const volume = Math.round(baseVol * volNoise * spike);

    series.push({
      date: dt.toISOString().slice(0, 10),
      close: Number(price.toFixed(2)),
      volume,
    });
  }

  // Oldest -> newest
  return series.reverse();
}

/**
 * Fetch mock stock list.
 * @returns {{ symbol: string, name: string, sector?: string }[]}
 */
function listStocks() {
  return STOCKS;
}

/**
 * Fetch historical data. Currently uses mock generation by default.
 *
 * Later you can swap this for real Yahoo Finance data.
 *
 * @param {string} symbol
 * @param {number} tradingDays
 */
async function getHistoricalDaily(symbol, tradingDays) {
  // Placeholder for future real provider.
  return generateMockHistory(symbol, tradingDays);
}

module.exports = {
  listStocks,
  getHistoricalDaily,
};
