/**
 * Placeholder “AI” explanation generator.
 * Replace the implementation later with an OpenAI call.
 *
 * @param {{
 *  symbol: string,
 *  name: string,
 *  signals: {
 *    breakout: boolean,
 *    volumeSpike: boolean,
 *    reversal: boolean,
 *    signalType: string,
 *    changePct: number,
 *    volumeSpikeMultiple?: number,
 *    nearBreakout?: boolean,
 *    statusLabel?: string,
 *    opportunityType?: string,
 *    confidence?: string
 *  }
 * }} stockData
 * @param {{ mode?: 'beginner'|'pro' }} [options]
 */
function generateExplanation(stockData, options = {}) {
  const { name, signals } = stockData;
  const mode = options.mode || 'beginner';

  const changeWord = signals.changePct >= 0 ? 'up' : 'down';
  const changeAbs = Math.abs(signals.changePct || 0).toFixed(2);
  const volMult = signals.volumeSpikeMultiple ? Number(signals.volumeSpikeMultiple).toFixed(2) : null;

  /**
   * Output format:
   * - line1: what happened
   * - line2: why it matters
   */
  const out = {
    line1: '',
    line2: '',
    mode,
  };

  if (signals.breakout) {
    out.line1 = `${name} has broken its recent resistance with ${signals.volumeSpike ? 'heavy' : 'steady'} buying activity.`;
    out.line2 =
      mode === 'beginner'
        ? 'This often means the stock could keep moving up in the short term, but watch if it holds above the breakout level.'
        : 'Breakouts can attract momentum traders; holding above the prior high increases continuation odds.';
    return out;
  }

  if (signals.reversal) {
    out.line1 = `${name} is showing a short-term reversal after a dip, closing higher today.`;
    out.line2 =
      mode === 'beginner'
        ? 'This can be an early hint that selling pressure is easing and buyers are stepping in.'
        : 'Reversal patterns can signal a near-term trend shift; confirmation comes from follow-through buying.';
    return out;
  }

  if (signals.volumeSpike) {
    out.line1 = `${name} is seeing a demand surge${volMult ? ` (~${volMult}× normal volume)` : ''} while price is ${changeWord} ${changeAbs}%.`;
    out.line2 =
      mode === 'beginner'
        ? 'Big volume means more attention. If price also starts rising, it can turn into a momentum move.'
        : 'Unusual volume often precedes volatility; direction confirmation matters (trend/levels).';
    return out;
  }

  // Intelligent “no strong signal” states.
  if (signals.nearBreakout) {
    out.line1 = `${name} is trading close to its recent highs, but hasn’t confirmed a breakout yet.`;
    out.line2 =
      mode === 'beginner'
        ? 'Monitoring: if price pushes above the recent high with stronger volume, it can become a clean setup.'
        : 'Watch for a close above resistance plus expanding volume for confirmation.';
    return out;
  }

  out.line1 = `${name} is moving quietly today with no clear breakout signal.`;
  out.line2 =
    mode === 'beginner'
      ? 'Monitoring: no strong signal yet, but we keep it on radar in case volume builds.'
      : 'Low-conviction state; wait for a catalyst (breakout/volume expansion).';
  return out;
}

module.exports = { generateExplanation };
