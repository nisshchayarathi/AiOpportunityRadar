# AI Opportunity Radar — Backend

Express API that generates mock historical market data, detects opportunity signals, and returns beginner-friendly placeholder AI explanations.

## Run
```bash
npm install
npm run dev
```

## Gemini setup
Set `GEMINI_API_KEY` to enable real AI insights.

```bash
# .env
GEMINI_API_KEY=your_key_here
```

## Endpoints
- `GET /health`
- `GET /stocks?filter=all|gainers|volume`
- `GET /stock/:symbol`

## Key modules
- `src/services/marketDataService.js`: mock market data generator (swap to Yahoo Finance later)
- `src/logic/signals.js`: breakout / volume spike / reversal detection and scoring
- `src/ai/generateExplanation.js`: placeholder explanation generator
