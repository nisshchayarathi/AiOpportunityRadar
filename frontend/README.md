# AI Opportunity Radar — Frontend

React UI for the AI Opportunity Radar demo.

## Run
```bash
npm install
npm run dev
```

## Configuration
The frontend calls the backend directly.

```bash
# .env (optional)
VITE_API_URL=http://localhost:4000
```

## Pages
- Dashboard: Top Opportunities Today + bonus “Missed Opportunities”, includes filters (Top Gainers / Volume Spike)
- Stock Detail: 1-month price chart, detected signals, AI explanation
