# AI Opportunity Radar (Indian Stocks)

Full-stack demo that detects actionable stock opportunities (breakout / reversal / high volume) and adds beginner-friendly AI explanations (placeholder text).

## Tech
- Frontend: React + Vite + Tailwind CSS + Recharts
- Backend: Node.js + Express
- Data: Mock market data generator (easy to swap for Yahoo Finance later)

## Run locally

### 1) Backend
```bash
cd backend
npm install
npm run dev
```
Backend runs on `http://localhost:4000`.

### Gemini AI (optional)
To enable real AI insights (instead of fallback text), set `GEMINI_API_KEY` in `backend/.env`.

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

Optional: set `VITE_API_URL` to point to another backend.
```bash
# frontend/.env
VITE_API_URL=http://localhost:4000
```

## API
- `GET /stocks?filter=all|gainers|volume`
- `GET /stock/:symbol`

## Opportunity logic (backend)
- Breakout: today close > max close of last 10 trading days
- Volume spike: today volume > 2× avg volume of last 10 trading days
- Ranking: combined score (breakout/volume/reversal + change%)

## AI explanations
`backend/src/ai/generateExplanation.js` returns deterministic placeholder text. Replace later with an OpenAI call.
