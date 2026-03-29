const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { router: stocksRouter } = require('./routes/stocks');

const app = express();

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Routes ---
app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/', stocksRouter);

// --- Server ---
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend running on http://localhost:${PORT}`);
});
