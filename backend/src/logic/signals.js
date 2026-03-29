/**
 * Compute opportunity signals from daily historical data.
 * Requirements implemented:
 * - Breakout: current price > max close of last 10 days (excluding today)
 * - Volume spike: current volume > 2x average volume of last 10 days (excluding today)
 * - Combine signals to rank stocks
 */

/**
 * Simulate a win-rate number to make cards feel like a decision system.
 * This is intentionally a placeholder (demo-only) and should be replaced with
 * real backtesting later.
 *
 * @param {'Breakout'|'Reversal'|'High Volume'|'Monitoring'|'Potential Setup'|'Weak Signal'|'None'} label
 */
function simulatedWinRate(label) {
  if (label === 'Breakout') return 68;
  if (label === 'Reversal') return 61;
  if (label === 'High Volume') return 57;
  if (label === 'Potential Setup') return 58;
  if (label === 'Monitoring') return 53;
  if (label === 'Weak Signal') return 49;
  return 50;
}

/**
 * @param {number} score
 * @returns {'High'|'Medium'|'Low'}
 */
function confidenceFromScore(score) {
  if (score >= 4.2) return 'High';
  if (score >= 2.3) return 'Medium';
  return 'Low';
}

/**
 * @param {{ breakout: boolean, volumeSpike: boolean, reversal: boolean, changePct: number, volumeSpikeMultiple: number, nearBreakout: boolean }} x
 */
function opportunityTypeFromSignals(x) {
  if (x.breakout) return 'Short-term Momentum';
  if (x.reversal) return 'Mean Reversion';
  if (x.volumeSpike) return 'Demand Surge';
  if (x.nearBreakout || x.volumeSpikeMultiple >= 1.3) return 'Potential Setup';
  if (Math.abs(x.changePct) >= 1.2) return 'Monitoring';
  return 'Monitoring';
}

/**
 * Promote “No Signal” into intelligent states.
 *
 * @param {{ breakout: boolean, volumeSpike: boolean, reversal: boolean, nearBreakout: boolean, volumeSpikeMultiple: number, score: number }} x
 */
function statusLabelFromSignals(x) {
  if (x.breakout) return 'Breakout';
  if (x.reversal && x.volumeSpike) return 'Reversal';
  if (x.volumeSpike) return 'High Volume';

  // Not a strict signal, but something worth watching.
  if (x.nearBreakout || x.volumeSpikeMultiple >= 1.25 || x.score >= 2.0) return 'Potential Setup';

  // Default fallback: still feels “smart” instead of dead.
  return x.volumeSpikeMultiple >= 1.05 ? 'Monitoring' : 'Weak Signal';
}

/**
 * @param {number} score
 */
function strengthFromScore(score) {
  if (score >= 4.2) return 'Strong';
  if (score >= 2.3) return 'Medium';
  return 'Weak';
}

/**
 * @param {{ date: string, close: number, volume: number }[]} history
 */
function detectSignals(history) {
  if (!Array.isArray(history) || history.length < 12) {
    return {
      breakout: false,
      volumeSpike: false,
      reversal: false,
      signalType: 'None',
      score: 0,
      changePct: 0,
      currentPrice: null,
      currentVolume: null,
      volumeSpikeMultiple: 0,
      nearBreakout: false,
      statusLabel: 'Weak Signal',
      opportunityType: 'Monitoring',
      confidence: 'Low',
      strength: 'Weak',
      whyThisMatters: {
        winRatePct: 50,
        text: 'Why this matters: This pattern has historically worked ~50% of the time (simulated).',
      },
    };
  }

  const last = history[history.length - 1];
  const prev = history[history.length - 2];

  const currentPrice = last.close;
  const currentVolume = last.volume;

  const changePct = prev.close === 0 ? 0 : ((currentPrice - prev.close) / prev.close) * 100;

  // Lookback excludes today's bar.
  const lookback = history.slice(-11, -1); // 10 days

  const maxClose10 = Math.max(...lookback.map((d) => d.close));
  const avgVol10 = lookback.reduce((sum, d) => sum + d.volume, 0) / lookback.length;

  const breakout = currentPrice > maxClose10;
  const volumeSpike = currentVolume > 2 * avgVol10;

  const volumeSpikeMultiple = avgVol10 === 0 ? 0 : currentVolume / avgVol10;
  const nearBreakout = currentPrice >= 0.98 * maxClose10;

  // Simple V-shape reversal heuristic for demo.
  const c0 = history[history.length - 1].close;
  const c1 = history[history.length - 2].close;
  const c2 = history[history.length - 3].close;
  const reversal = c0 > c1 && c1 < c2;

  /** @type {'Breakout'|'Reversal'|'High Volume'|'None'} */
  let signalType = 'None';
  if (breakout) signalType = 'Breakout';
  else if (reversal && volumeSpike) signalType = 'Reversal';
  else if (volumeSpike) signalType = 'High Volume';

  // Ranking score: prioritize breakout + volume, then change%.
  const score =
    (breakout ? 3 : 0) +
    (volumeSpike ? 2 : 0) +
    (reversal ? 1 : 0) +
    Math.min(3, Math.abs(changePct) / 2);

  const scoreRounded = Number(score.toFixed(3));
  const strength = strengthFromScore(scoreRounded);
  const statusLabel = statusLabelFromSignals({
    breakout,
    volumeSpike,
    reversal,
    nearBreakout,
    volumeSpikeMultiple,
    score: scoreRounded,
  });
  const opportunityType = opportunityTypeFromSignals({
    breakout,
    volumeSpike,
    reversal,
    changePct,
    volumeSpikeMultiple,
    nearBreakout,
  });
  const confidence = confidenceFromScore(scoreRounded);
  const winRatePct = simulatedWinRate(statusLabel);

  return {
    breakout,
    volumeSpike,
    reversal,
    signalType,
    score: scoreRounded,
    changePct: Number(changePct.toFixed(2)),
    currentPrice,
    currentVolume,
    volumeSpikeMultiple: Number(volumeSpikeMultiple.toFixed(2)),
    nearBreakout,
    statusLabel,
    opportunityType,
    confidence,
    strength,
    whyThisMatters: {
      winRatePct,
      text: `Why this matters: This pattern has historically worked ${winRatePct}% of the time (simulated).`,
    },
  };
}

module.exports = { detectSignals };
