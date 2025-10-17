# StockVision Backend API

Backend API untuk platform analitik saham StockVision yang mengintegrasikan data real-time dari Yahoo Finance.

## Features

- **Real-time Stock Data**: Mengambil data saham Indonesia dari Yahoo Finance
- **Historical Data**: Data historis dengan berbagai periode dan interval
- **Technical Indicators**: SMA, RSI, MACD, Bollinger Bands
- **Stock Prediction**: Mock implementation untuk LSTM/GRU/XGBoost models
- **Chart Analysis**: AI pattern recognition (mock implementation)
- **Trading Signals**: BUY/SELL/HOLD recommendations
- **Trending Stocks**: Data saham populer real-time
- **External Factors Analysis**: Makro ekonomi, global market, dan market sentiment untuk enhanced predictions

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the server:
```bash
python app.py
```

Server akan berjalan di `http://localhost:5000`

## API Endpoints

### Health Check
```
GET /health
```

### Get Stock List
```
GET /api/stocks/list
```

### Get Stock Quote
```
GET /api/stocks/quote/{symbol}
```
Example: `/api/stocks/quote/BBCA`

### Get Stock History
```
GET /api/stocks/history/{symbol}?period=3mo&interval=1d
```
Parameters:
- `period`: 1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max
- `interval`: 1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo

### Predict Stock Price
```
POST /api/stocks/predict/{symbol}
```
Body:
```json
{
  "model": "LSTM",
  "days": 7
}
```
Models: LSTM, GRU, XGBoost

### Analyze Chart
```
POST /api/chart/analyze
```
Body:
```json
{
  "image": "base64_encoded_image"
}
```

### Get Trending Stocks
```
GET /api/stocks/trending
```

### Get External Factors Analysis
```
GET /api/market/external-factors
```
Returns:
- **Macro Economic Data**: BI Rate, Inflation, GDP, USD/IDR
- **Global Market Data**: S&P 500, Nasdaq, Nikkei, Oil, Gold
- **Market Sentiment**: IHSG, Volume, Foreign Flow, Market Breadth
- **Sector Performance**: Performance & relative strength by sector
- **Overall Score**: Composite market health score (0-100)
- **Market Regime**: Bull/Bear/Sideways/Volatile
- **Risk Level**: Low/Medium/High/Extreme

## Technical Indicators

Backend menghitung indikator teknikal berikut:
- **SMA (Simple Moving Average)**: 20-day dan 50-day
- **RSI (Relative Strength Index)**: 14-day period
- **MACD (Moving Average Convergence Divergence)**: 12, 26, 9 periods
- **Bollinger Bands**: 20-day period, 2 standard deviations

## Trading Signals

Signal generation berdasarkan:
- RSI: < 30 (oversold/BUY), > 70 (overbought/SELL)
- MACD: Crossover signals
- Bollinger Bands: Price relative to bands

## Supported Indonesian Stocks

30+ saham dari berbagai sektor:
- Banking: BBCA, BBRI, BMRI, BBNI
- Technology: TLKM, GOTO, EMTK
- Consumer: UNVR, ICBP, INDF
- Automotive: ASII, UNTR
- Mining: ADRO, PTBA, ANTM

## Notes

- Stock predictions menggunakan mock implementation. Untuk production, implementasikan model ML yang sebenarnya.
- Chart analysis menggunakan pattern recognition mock. Integrate dengan computer vision model untuk hasil yang akurat.
- Data diambil dari Yahoo Finance API melalui yfinance library.
- Semua saham Indonesia menggunakan suffix .JK (Jakarta Stock Exchange).

## CORS

CORS enabled untuk semua origins. Untuk production, konfigurasikan CORS dengan lebih ketat:

```python
CORS(app, resources={r"/api/*": {"origins": "https://yourdomain.com"}})
```

## Error Handling

API mengembalikan error responses dalam format:
```json
{
  "error": "Error message"
}
```

Status codes:
- 200: Success
- 404: Data not found
- 500: Server error
