# StockVision Backend (Node.js Alternative)

Simple Express.js backend sebagai alternatif dari Python Flask.

## 🚀 Quick Start

```bash
# Install dependencies
cd backend-node
npm install

# Run server
npm start

# Or run with auto-reload (development)
npm run dev
```

Server akan berjalan di `http://localhost:5000`

## 📡 Available Endpoints

- `GET /health` - Health check
- `GET /api/stocks/list` - List semua saham
- `GET /api/stocks/quote/:symbol` - Get stock quote
- `GET /api/stocks/history/:symbol?period=1mo` - Get historical data
- `GET /api/stocks/trending` - Get trending stocks
- `POST /api/stocks/predict/:symbol` - Predict stock price

## 📝 Notes

Backend ini menggunakan **simulated data** untuk development. Untuk production dengan real Yahoo Finance data, gunakan Python backend (`/backend/app.py`) yang sudah terintegrasi dengan `yfinance` library.

## 🔄 Switch to Python Backend

Untuk menggunakan real market data:

1. Install Python (lihat README.md di root)
2. Setup Python backend (`cd backend && pip3 install -r requirements.txt`)
3. Run `python3 app.py`

Kedua backend kompatibel dan menggunakan endpoint yang sama!
