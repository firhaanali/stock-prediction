// Simple Node.js backend alternative for StockVision
// Run with: node backend-node/server.js

const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Indonesian stocks database
const STOCKS = {
  'BBCA': { name: 'Bank Central Asia', sector: 'Banking', basePrice: 8750 },
  'BBRI': { name: 'Bank Rakyat Indonesia', sector: 'Banking', basePrice: 4980 },
  'BMRI': { name: 'Bank Mandiri', sector: 'Banking', basePrice: 5650 },
  'BBNI': { name: 'Bank Negara Indonesia', sector: 'Banking', basePrice: 4520 },
  'TLKM': { name: 'Telkom Indonesia', sector: 'Telecommunications', basePrice: 3850 },
  'ASII': { name: 'Astra International', sector: 'Automotive', basePrice: 5200 },
  'UNVR': { name: 'Unilever Indonesia', sector: 'Consumer Goods', basePrice: 4250 },
  'ICBP': { name: 'Indofood CBP', sector: 'Consumer Goods', basePrice: 9850 },
  'GOTO': { name: 'GoTo Gojek Tokopedia', sector: 'Technology', basePrice: 120 },
  'ADRO': { name: 'Adaro Energy', sector: 'Mining', basePrice: 2980 },
  'ANTM': { name: 'Aneka Tambang', sector: 'Mining', basePrice: 1650 },
};

// Simulate stock price with random fluctuation
function getStockQuote(symbol) {
  const stock = STOCKS[symbol];
  if (!stock) {
    throw new Error('Stock not found');
  }

  const basePrice = stock.basePrice;
  const change = (Math.random() - 0.5) * basePrice * 0.03; // ±3% variation
  const price = basePrice + change;
  const changePercent = (change / basePrice) * 100;

  return {
    symbol,
    price: Math.round(price * 100) / 100,
    change: Math.round(change * 100) / 100,
    changePercent: Math.round(changePercent * 100) / 100,
    volume: Math.floor(Math.random() * 10000000) + 1000000,
    marketCap: Math.floor(price * 1000000000),
    dayHigh: Math.round((price + Math.abs(change) * 0.5) * 100) / 100,
    dayLow: Math.round((price - Math.abs(change) * 0.5) * 100) / 100,
    open: Math.round((basePrice + (Math.random() - 0.5) * 100) * 100) / 100,
    previousClose: basePrice,
    timestamp: new Date().toISOString(),
  };
}

// Generate historical data
function getHistoricalData(symbol, days = 30) {
  const stock = STOCKS[symbol];
  if (!stock) {
    throw new Error('Stock not found');
  }

  const data = [];
  const basePrice = stock.basePrice;

  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const trend = (days - i) * 30;
    const volatility = (Math.random() - 0.5) * 200;
    const close = basePrice + trend + volatility;
    const open = close + (Math.random() - 0.5) * 100;
    const high = Math.max(open, close) + Math.random() * 50;
    const low = Math.min(open, close) - Math.random() * 50;

    data.push({
      date: date.toISOString().split('T')[0],
      timestamp: date.getTime(),
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume: Math.floor(Math.random() * 5000000) + 500000,
    });
  }

  return data;
}

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/api/stocks/list', (req, res) => {
  const stocks = Object.keys(STOCKS).map(symbol => ({
    symbol,
    ...STOCKS[symbol],
  }));
  res.json({ stocks });
});

app.get('/api/stocks/quote/:symbol', (req, res) => {
  try {
    const symbol = req.params.symbol.replace('.JK', '').toUpperCase();
    const quote = getStockQuote(symbol);
    res.json(quote);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

app.get('/api/stocks/history/:symbol', (req, res) => {
  try {
    const symbol = req.params.symbol.replace('.JK', '').toUpperCase();
    const period = req.query.period || '1mo';
    
    let days = 30;
    if (period === '1wk') days = 7;
    else if (period === '3mo') days = 90;
    else if (period === '6mo') days = 180;

    const data = getHistoricalData(symbol, days);
    res.json({
      symbol,
      data,
      indicators: {
        sma_20: null,
        sma_50: null,
        rsi: null,
      },
    });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

app.get('/api/stocks/trending', (req, res) => {
  const trending = Object.keys(STOCKS).slice(0, 10).map(symbol => {
    const quote = getStockQuote(symbol);
    return {
      symbol,
      name: STOCKS[symbol].name,
      sector: STOCKS[symbol].sector,
      ...quote,
    };
  });
  res.json({ stocks: trending });
});

app.get('/api/market/overview', (req, res) => {
  // Simulated market overview
  const baseIHSG = 7245.32;
  const change = (Math.random() - 0.5) * 100;
  const changePercent = (change / baseIHSG) * 100;
  
  res.json({
    ihsg: Math.round((baseIHSG + change) * 100) / 100,
    ihsgChange: Math.round(changePercent * 100) / 100,
    volume: Math.round((Math.random() * 5 + 10) * 10) / 10,
    gainers: Math.floor(Math.random() * 100 + 200),
    losers: Math.floor(Math.random() * 100 + 150),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/stocks/predict/:symbol', (req, res) => {
  const symbol = req.params.symbol.replace('.JK', '').toUpperCase();
  const model = req.body.model || 'LSTM';
  const days = req.body.days || 7;

  const stock = STOCKS[symbol];
  if (!stock) {
    return res.status(404).json({ error: 'Stock not found' });
  }

  const predictions = [];
  const basePrice = stock.basePrice;
  const trend = 50;

  for (let i = 1; i <= days; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const price = basePrice + (trend * i) + (Math.random() - 0.4) * 100;

    predictions.push({
      date: date.toISOString().split('T')[0],
      price: Math.round(price * 100) / 100,
      confidence: 0.85 + Math.random() * 0.1,
    });
  }

  res.json({
    symbol,
    model,
    current_price: basePrice,
    predictions,
    predicted_change: trend * days,
    predicted_change_percent: (trend * days / basePrice) * 100,
    signal: trend > 0 ? 'BUY' : 'SELL',
    indicators: {},
    accuracy: model === 'LSTM' ? 87.5 : model === 'GRU' ? 84.2 : 81.8,
    timestamp: new Date().toISOString(),
  });
});

const PORT = 5001;
app.listen(PORT, () => {
  console.log(`🚀 StockVision Backend (Node.js) running on http://localhost:${PORT}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health`);
});
