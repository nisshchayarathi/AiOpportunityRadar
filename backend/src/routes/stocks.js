const express = require('express');
const { listStocks, getHistoricalDaily } = require('../services/marketDataService');
const { detectSignals } = require('../logic/signals');
const { generateAIInsight } = require('../ai/aiService');
const { generateExplanation } = require('../ai/generateExplanation');

const router = express.Router();

/**
 * GET /stocks
 * Returns a ranked list of stocks with today’s signals.
 */
router.get('/stocks', async (req, res) => {
  try {
    const filter = String(req.query.filter || 'all');
    /** @type {'beginner'|'pro'} */
    const explainMode = req.query.explainMode === 'pro' ? 'pro' : 'beginner';

    // Performance: only call AI for top N cards.
    const AI_TOP_N = 5;

    const stocks = listStocks();

    const base = await Promise.all(
      stocks.map(async (s) => {
        const history = await getHistoricalDaily(s.symbol, 30);
        const signals = detectSignals(history);
        const placeholder = generateExplanation({ symbol: s.symbol, name: s.name, signals }, { mode: explainMode });
        return {
          symbol: s.symbol,
          name: s.name,
          sector: s.sector,
          currentPrice: signals.currentPrice,
          changePct: signals.changePct,
          currentVolume: signals.currentVolume,
          volumeSpikeMultiple: signals.volumeSpikeMultiple,
          signals: {
            breakout: signals.breakout,
            volumeSpike: signals.volumeSpike,
            reversal: signals.reversal,
            signalType: signals.signalType,
            score: signals.score,
            statusLabel: signals.statusLabel,
            opportunityType: signals.opportunityType,
            confidence: signals.confidence,
            strength: signals.strength,
            whyThisMatters: signals.whyThisMatters,
          },
          // placeholder until AI fill-in
          aiInsight: {
            ...placeholder,
            source: 'Fallback System',
          },
        };
      })
    );

    let filtered = base;
    if (filter === 'gainers') {
      filtered = base.filter((r) => r.changePct > 0).sort((a, b) => b.changePct - a.changePct);
    } else if (filter === 'volume') {
      filtered = base.filter((r) => r.signals.volumeSpike).sort((a, b) => b.signals.score - a.signals.score);
    } else {
      filtered = base.sort((a, b) => b.signals.score - a.signals.score);
    }

    // Call Gemini for top N only, then patch those cards.
    const topForAi = filtered.slice(0, AI_TOP_N);
    const aiPairs = await Promise.all(
      topForAi.map(async (item) => {
        const structured = await generateAIInsight({
          symbol: item.symbol,
          name: item.name,
          signals: {
            statusLabel: item.signals.statusLabel,
            changePct: item.changePct,
            volumeSpikeMultiple: item.volumeSpikeMultiple,
          },
        });

        // Convert structured JSON into the UI contract (line1/line2).
        const lines = String(structured.explanation || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        const line1 = lines[0] || item.aiInsight.line1;
        const line2 = lines[1] || item.aiInsight.line2;

        // Map AI type/confidence to what the UI already displays.
        const mappedType =
          structured.type === 'short-term'
            ? 'Short-term Momentum'
            : structured.type === 'long-term'
              ? 'Long-term Trend'
              : 'Monitoring';
        const mappedConfidence =
          structured.confidence === 'high'
            ? 'High'
            : structured.confidence === 'medium'
              ? 'Medium'
              : 'Low';

        return {
          symbol: item.symbol,
          aiInsight: { line1, line2, mode: explainMode, source: structured.source },
          opportunityType: mappedType,
          confidence: mappedConfidence,
          aiStructured: structured,
        };
      })
    );

    const aiBySymbol = new Map(aiPairs.map((p) => [p.symbol, p]));
    const results = base.map((r) => {
      const patch = aiBySymbol.get(r.symbol);
      if (!patch) return r;
      return {
        ...r,
        aiInsight: patch.aiInsight,
        signals: {
          ...r.signals,
          opportunityType: patch.opportunityType,
          confidence: patch.confidence,
        },
        aiStructured: patch.aiStructured,
      };
    });

    // Rebuild filtered list based on the patched results.
    if (filter === 'gainers') {
      filtered = results.filter((r) => r.changePct > 0).sort((a, b) => b.changePct - a.changePct);
    } else if (filter === 'volume') {
      filtered = results.filter((r) => r.signals.volumeSpike).sort((a, b) => b.signals.score - a.signals.score);
    } else {
      filtered = results.sort((a, b) => b.signals.score - a.signals.score);
    }

    // Top opportunities + a simple “missed” list for the demo.
    const top = filtered.slice(0, 10);
    const missed = results
      .filter((r) => !r.signals.breakout && !r.signals.volumeSpike)
      .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
      .slice(0, 5);

    // Storytelling banner: find a “yesterday breakout” from yesterday’s bar.
    const storyCandidates = await Promise.all(
      stocks.map(async (s) => {
        const history = await getHistoricalDaily(s.symbol, 30);
        const yesterdayHistory = history.slice(0, -1);
        const ySignals = detectSignals(yesterdayHistory);
        return {
          symbol: s.symbol,
          name: s.name,
          ySignals,
        };
      })
    );

    const yesterdayBreakout = storyCandidates
      .filter((c) => c.ySignals.breakout)
      .sort((a, b) => Math.abs(b.ySignals.changePct) - Math.abs(a.ySignals.changePct))[0];

    const story = yesterdayBreakout
      ? {
          missedOpportunityBanner: `Yesterday, ${yesterdayBreakout.name} gave a ${
            yesterdayBreakout.ySignals.changePct >= 0 ? '+' : ''
          }${yesterdayBreakout.ySignals.changePct}% Momentum Breakout — missed opportunity`,
          symbol: yesterdayBreakout.symbol,
        }
      : {
          missedOpportunityBanner: 'Yesterday had no clean breakout signals — stay ready for the next setup.',
          symbol: null,
        };

    res.json({
      asOf: new Date().toISOString(),
      filter,
      explainMode,
      story,
      topOpportunities: top,
      missedOpportunities: missed,
      all: results,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ error: 'Failed to compute opportunities.' });
  }
});

/**
 * GET /stock/:symbol
 * Returns 1-month chart data + detected signals + explanation.
 */
router.get('/stock/:symbol', async (req, res) => {
  try {
    const symbol = String(req.params.symbol);
    /** @type {'beginner'|'pro'} */
    const explainMode = req.query.explainMode === 'pro' ? 'pro' : 'beginner';
    const stock = listStocks().find((s) => s.symbol === symbol);

    if (!stock) {
      return res.status(404).json({ error: 'Unknown symbol' });
    }

    const history = await getHistoricalDaily(symbol, 30);
    const signals = detectSignals(history);

    // For the detail page, we can afford an AI call.
    const structured = await generateAIInsight({
      symbol,
      name: stock.name,
      signals: {
        statusLabel: signals.statusLabel,
        changePct: signals.changePct,
        volumeSpikeMultiple: signals.volumeSpikeMultiple,
      },
    });

    const lines = String(structured.explanation || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const aiInsight = {
      line1: lines[0] || generateExplanation({ symbol, name: stock.name, signals }, { mode: explainMode }).line1,
      line2: lines[1] || generateExplanation({ symbol, name: stock.name, signals }, { mode: explainMode }).line2,
      mode: explainMode,
      source: structured.source,
    };

    // Map AI type/confidence into signals fields the UI already displays.
    const mappedType =
      structured.type === 'short-term'
        ? 'Short-term Momentum'
        : structured.type === 'long-term'
          ? 'Long-term Trend'
          : signals.opportunityType;
    const mappedConfidence =
      structured.confidence === 'high'
        ? 'High'
        : structured.confidence === 'medium'
          ? 'Medium'
          : 'Low';

    return res.json({
      asOf: new Date().toISOString(),
      explainMode,
      symbol,
      name: stock.name,
      sector: stock.sector,
      signals: {
        ...signals,
        opportunityType: mappedType,
        confidence: mappedConfidence,
      },
      aiInsight,
      aiStructured: structured,
      history,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch stock details.' });
  }
});

module.exports = { router };
