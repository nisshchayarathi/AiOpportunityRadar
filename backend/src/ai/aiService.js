/**
 * Gemini AI service (Google Generative AI SDK).
 *
 * - Uses GEMINI_API_KEY from environment
 * - Provides generateAIInsight(stockData)
 * - Returns structured JSON (explanation/type/confidence)
 * - Safe parsing + fallback (never crashes the server)
 * - Basic in-memory caching (demo-friendly)
 */

const DEFAULT_MODEL = 'gemini-2.5-flash';

// Debug mode (optional): set GEMINI_DEBUG=true/false.
// Defaults to true to make verification obvious during development.
const DEBUG = process.env.GEMINI_DEBUG ? process.env.GEMINI_DEBUG === 'true' : true;

/** @typedef {'low'|'medium'|'high'} AiConfidence */
/** @typedef {'short-term'|'long-term'|'none'} AiOpportunityType */

/**
 * @typedef {{
 *  explanation: string,
 *  type: AiOpportunityType,
 *  confidence: AiConfidence,
 *  source: 'Gemini AI'|'Fallback System'
 * }} AiInsight
 */

/**
 * Very small TTL cache to avoid re-calling Gemini too often in a demo.
 * Keyed by a stable string derived from stock + signals.
 */
const CACHE_TTL_MS = 10 * 60 * 1000;
/** @type {Map<string, { value: AiInsight, expiresAt: number }>} */
const cache = new Map();

let cachedClient = null;
let cachedModel = null;

async function getGeminiModel() {
  if (cachedModel) return cachedModel;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  // Use dynamic import so this module works reliably under CommonJS.
  const mod = await import('@google/generative-ai');
  const { GoogleGenerativeAI } = mod;

  cachedClient = cachedClient || new GoogleGenerativeAI(apiKey);
  cachedModel = cachedClient.getGenerativeModel({ model: DEFAULT_MODEL });
  return cachedModel;
}

/**
 * Extract a JSON object from model output (handles code fences / extra text).
 * @param {string} text
 */
function extractJsonObject(text) {
  if (!text) return null;

  // Remove common code-fence wrappers.
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```/g, '').trim();

  // Find the first {...} block.
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null;
  return cleaned.slice(firstBrace, lastBrace + 1);
}

/**
 * Normalize and validate the parsed object into AiInsight.
 * @param {any} obj
 * @returns {AiInsight|null}
 */
function coerceInsight(obj) {
  if (!obj || typeof obj !== 'object') return null;

  // Gemini may return different key casing / spacing even when asked for JSON.
  // Accept a few common variants to keep integration resilient.
  const explanationRaw =
    obj.explanation ??
    obj.Explanation ??
    obj.EXPLANATION ??
    obj['Explanation'] ??
    obj['explanation'];

  const typeRaw =
    obj.type ??
    obj.Type ??
    obj['Opportunity Type'] ??
    obj['Opportunity type'] ??
    obj['opportunity type'] ??
    obj['opportunity_type'] ??
    obj.opportunityType ??
    obj.OpportunityType ??
    obj['OpportunityType'] ??
    obj.opportunity_type;

  const confidenceRaw =
    obj.confidence ??
    obj.Confidence ??
    obj.CONFIDENCE ??
    obj['Confidence'] ??
    obj['confidence'];

  const explanation = typeof explanationRaw === 'string' ? explanationRaw.trim() : '';
  let type = typeof typeRaw === 'string' ? typeRaw.trim().toLowerCase() : '';
  let confidence = typeof confidenceRaw === 'string' ? confidenceRaw.trim().toLowerCase() : '';

  // Allow a few variants.
  if (type === 'short term' || type === 'shortterm' || type === 'short') type = 'short-term';
  if (type === 'long term' || type === 'longterm' || type === 'long') type = 'long-term';
  if (type === 'na' || type === 'n/a') type = 'none';

  if (confidence === 'med') confidence = 'medium';

  /** @type {AiOpportunityType} */
  const typeOk = type === 'short-term' || type === 'long-term' || type === 'none' ? type : 'none';
  /** @type {AiConfidence} */
  const confOk = confidence === 'low' || confidence === 'medium' || confidence === 'high' ? confidence : 'low';

  const safeExplanation = explanation
    ? explanation
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join('\n')
    : '';

  if (!safeExplanation) return null;

  return { explanation: safeExplanation, type: typeOk, confidence: confOk, source: 'Gemini AI' };
}

/**
 * Fallback used when Gemini is unavailable or fails.
 * @param {{ name: string, changePct: number, volumeSpikeMultiple: number, statusLabel: string }} s
 * @returns {AiInsight}
 */
function fallbackInsight(s) {
  const changeWord = s.changePct >= 0 ? 'up' : 'down';
  const line1 = `${s.name} is ${changeWord} ${Math.abs(s.changePct).toFixed(2)}% with ${s.volumeSpikeMultiple.toFixed(2)}× normal volume.`;
  const line2 =
    s.statusLabel === 'Breakout'
      ? 'Momentum breakout signal detected. Watch if it holds above the recent high.'
      : s.statusLabel === 'High Volume'
        ? 'Demand is rising. If price follows through, momentum can build.'
        : s.statusLabel === 'Reversal'
          ? 'Short-term reversal pattern detected; confirmation matters.'
          : 'Monitoring: no strong breakout yet, but conditions can improve.';

  return {
    explanation: `${line1}\n${line2}`,
    type: s.statusLabel === 'Breakout' ? 'short-term' : 'none',
    confidence: s.statusLabel === 'Breakout' ? 'medium' : 'low',
    source: 'Fallback System',
  };
}

/**
 * Build the exact prompt requested.
 * @param {{
 *  name: string,
 *  price_change: number,
 *  volume_change: number,
 *  signal: string
 * }} x
 */
function buildPrompt(x) {
  return `You are an AI stock analyst for beginner investors.

Analyze the following stock data and return:

* Explanation (max 2 lines, simple language)
* Opportunity Type (short-term / long-term / none)
* Confidence (low / medium / high)

Stock Data:
Name: ${x.name}
Price Change: ${x.price_change}%
Volume Change: ${x.volume_change}x
Signal: ${x.signal}

Rules:

* No financial advice (no buy/sell)
* Be concise
* Use beginner-friendly language
* Return JSON format`;
}

/**
 * Generate AI-powered insight using Gemini.
 *
 * @param {{
 *  symbol: string,
 *  name: string,
 *  signals: { statusLabel: string, changePct: number, volumeSpikeMultiple: number }
 * }} stockData
 * @returns {Promise<AiInsight>}
 */
async function generateAIInsight(stockData) {
  const symbol = stockData?.symbol || '';
  const name = stockData?.name || symbol || 'This stock';
  const signals = stockData?.signals || {};
  const statusLabel = String(signals.statusLabel || 'Monitoring');
  const changePct = Number(signals.changePct || 0);
  const volumeSpikeMultiple = Number(signals.volumeSpikeMultiple || 1);

  const cacheKey = `${symbol}|${statusLabel}|${changePct.toFixed(2)}|${volumeSpikeMultiple.toFixed(2)}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    // Helpful verification without spamming: this indicates no external call was made.
    // eslint-disable-next-line no-console
    if (DEBUG) console.log('🗃️ Gemini cache hit for:', name);
    return cached.value;
  }

  try {
    const model = await getGeminiModel();
    if (!model) {
      const fb = fallbackInsight({ name, changePct, volumeSpikeMultiple, statusLabel });
      cache.set(cacheKey, { value: fb, expiresAt: Date.now() + CACHE_TTL_MS });
      return fb;
    }

    const prompt = buildPrompt({
      name,
      price_change: Number(changePct.toFixed(2)),
      volume_change: Number(volumeSpikeMultiple.toFixed(2)),
      signal: statusLabel,
    });

    // --- Verification logs ---
    // eslint-disable-next-line no-console
    console.log('🚀 Gemini API called for:', name);

    // Timing measurement (per request).
    const timerLabel = `Gemini API (${symbol || name})`;
    // eslint-disable-next-line no-console
    console.time(timerLabel);

    const result = await model.generateContent(prompt);
    // eslint-disable-next-line no-console
    console.timeEnd(timerLabel);

    // eslint-disable-next-line no-console
    console.log('✅ Gemini response received');

    const text = result?.response?.text?.() || '';

    // Raw response debugging (optional)
    // eslint-disable-next-line no-console
    if (DEBUG) console.log('RAW RESPONSE:', text);

    const jsonText = extractJsonObject(text);
    const parsed = jsonText ? JSON.parse(jsonText) : null;
    const insight = coerceInsight(parsed);
    if (!insight) throw new Error('Gemini returned unparseable JSON');

    cache.set(cacheKey, { value: insight, expiresAt: Date.now() + CACHE_TTL_MS });
    return insight;
  } catch (err) {
    // Never crash the server for AI issues.
    // eslint-disable-next-line no-console
    console.log('❌ Gemini API error:', err?.message || String(err));
    const fb = fallbackInsight({ name, changePct, volumeSpikeMultiple, statusLabel });
    cache.set(cacheKey, { value: fb, expiresAt: Date.now() + CACHE_TTL_MS });
    return fb;
  }
}

module.exports = {
  generateAIInsight,
};
