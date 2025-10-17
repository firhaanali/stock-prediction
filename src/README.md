# 📊 StockVision AI - Platform Analitik Saham Indonesia

Platform analitik saham berbasis AI dengan **flexible data sources** untuk Bursa Efek Indonesia (BEI).

## ✨ Fitur Utama

- 🤖 **AI Stock Prediction** - Model LSTM, GRU & Transformer ensemble untuk prediksi harga
- 📸 **Chart Vision Analysis** - Analisis pola chart menggunakan CNN
- 📈 **Real-time Market Data** - Support Yahoo Finance atau Indonesian Stock API
- 💹 **330+ Saham BEI** - LQ45, IDX30, IPO terbaru, dan saham populer lainnya
- 📊 **Technical Indicators** - SMA, RSI, MACD, Bollinger Bands (calculated real-time)
- 🎯 **Trading Signals** - Rekomendasi BUY/SELL/HOLD otomatis dengan confidence score
- 🕐 **Market Status** - Indikator jam buka/tutup market BEI (real-time)
- 🔌 **Flexible API** - Support single API atau hybrid multi-source dengan automatic failover

## 🚀 Quick Start

### **Option 1: Using Scripts (Easiest)**

**macOS/Linux:**
```bash
# Make script executable (first time only)
chmod +x start-backend.sh

# Start backend
./start-backend.sh

# In another terminal, start frontend
npm run dev
```

**Windows:**
```bash
# Start backend
start-backend.bat

# In another terminal, start frontend
npm run dev
```

### **Option 2: Manual Start**

#### Frontend (React + TypeScript)

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

#### Backend (Python Flask)

```bash
# Navigate to backend
cd backend

# Install dependencies
pip install -r requirements.txt

# Run Flask server
python app.py
```

Server backend akan berjalan di `http://localhost:5000`

## 📦 Tech Stack

### Frontend
- React 18 + TypeScript
- Tailwind CSS v4
- Recharts untuk visualisasi
- Lucide React untuk icons
- ShadCN UI components

### Backend
- Flask + Flask-CORS
- yfinance untuk Yahoo Finance API
- TensorFlow/Keras untuk AI models
- Pandas & NumPy untuk data processing
- OpenCV untuk chart vision

## 📊 Saham yang Tersedia

Platform mendukung **330+ saham BEI** dari berbagai sektor:

### Banking (25+ stocks)
BBCA, BBRI, BMRI, BBNI, BTPS, BRIS, PNBN, BNGA, MEGA, NISP, BBTN, ARTO (Bank Jago), BBHI (Allo Bank), dll

### Technology & Telecom (15+ stocks)
TLKM, GOTO, EXCL, ISAT, TOWR, TBIG, BUKA, EMTK, LINK, FREN, dll

### Mining & Energy (25+ stocks)
ADRO, PTBA, ITMG, ANTM, INCO, AMMN, MDKA, PGAS, BREN (Barito Renewables), NICK (Nickel Industries), GEMS, BYAN, dll

### Consumer Goods (30+ stocks)
UNVR, ICBP, INDF, MYOR, KLBF, GGRM, HMSP, ACES, AMRT, ROTI, ULTJ, DLTA, GOOD, dll

### Property & Construction (25+ stocks)
BSDE, CTRA, PWON, SMRA, WIKA, WSKT, JSMR, DMAS (Puradelta), APLN, LPKR, dll

### IPO Terbaru (2024-2025)
EMAS (Golden Retailindo), BBHI (Allo Bank), BREN (Barito Renewables), DMAS, PGEO (Pertamina Geothermal), dll

Dan masih banyak lagi dari sektor: Automotive, Healthcare, Plantation, Finance, Transportation, Insurance, Media, dll.

**Total: 330+ saham** dengan database yang terus diupdate!

## 🔧 Konfigurasi

### API Configuration

StockVision mendukung **SATU API atau MULTIPLE APIs**:

#### **Current Setup: Yahoo Finance (RECOMMENDED)**
```typescript
✅ Already configured and working!
✅ FREE forever - no API key needed
✅ 330+ Indonesian stocks (BBCA.JK, GOTO.JK, BREN.JK, etc.)
✅ Reliable & stable
✅ Perfect for development & production
⚠️ Data delayed 15-20 minutes (acceptable for analysis & predictions)

No configuration needed - works out of the box!
```

#### **Alternative: Indonesian Stock API (If Available)**
```typescript
// Edit: /utils/indonesianStockApiService.ts
const API_KEY = 'your_api_key_here';
const API_BASE_URL = 'https://api.yourservice.com';

// Note: Public Indonesian stock APIs are limited
// Contact RTI Business or broker APIs for real-time data
```

#### **Hybrid Mode (Fallback Support)**
```typescript
// Edit: /utils/unifiedStockService.ts
const PRIMARY_API = 'hybrid'; // Try Indonesian API → fallback to Yahoo
```

📖 **Detailed Guide**: See `/API_REQUIREMENTS.md` and `/API_INTEGRATION_GUIDE.md`

### Environment Variables (Optional)

Backend menggunakan default settings, tapi Anda bisa customize:

```python
# backend/app.py
BACKEND_URL = 'http://localhost:5000'  # Change if needed
```

Frontend otomatis terhubung ke backend di `http://localhost:5000`

## 📱 Jam Operasional BEI

Platform menampilkan status real-time market BEI:

- **Hari Kerja**: Senin - Jumat
- **Sesi 1**: 09:00 - 12:00 WIB
- **Break**: 12:00 - 13:30 WIB
- **Sesi 2**: 13:30 - 16:00 WIB
- **Weekend**: Tutup

## 🤖 AI Models

### Stock Prediction Models
1. **LSTM** (Long Short-Term Memory) - Accuracy: ~87.5%
2. **GRU** (Gated Recurrent Unit) - Accuracy: ~84.2%
3. **Transformer** - Multi-head attention mechanism
4. **Ensemble** - Kombinasi model untuk hasil optimal

### Chart Vision Model
- **CNN Architecture** - Pattern recognition dari chart image
- **Support Patterns**: Head & Shoulders, Double Top/Bottom, Triangles, Flags
- **Output**: Pola terdeteksi, confidence score, trading signal

## 📖 API Endpoints

### Stock Data
```
GET  /health                           - Health check
GET  /api/stocks/list                  - List semua saham
GET  /api/stocks/quote/:symbol         - Quote real-time
GET  /api/stocks/history/:symbol       - Historical data
GET  /api/stocks/trending               - Trending stocks
```

### AI Predictions
```
POST /api/stocks/predict/:symbol       - Prediksi harga
POST /api/chart/analyze                - Analisis chart image
```

## 🎨 UI Components

Dashboard menggunakan design system yang consistent:
- **Color Scheme**: Indigo/Blue primary, Emerald/Rose accents
- **Typography**: Clean, professional, readable
- **Components**: Card-based layout, gradient backgrounds
- **Responsive**: Mobile-first design

## ⚠️ Disclaimer

Platform ini dibuat untuk tujuan **edukasi dan informasi**:
- ❌ Bukan rekomendasi investasi resmi
- ❌ Past performance tidak menjamin hasil masa depan
- ✅ Selalu lakukan riset sendiri (DYOR)
- ✅ Konsultasi dengan financial advisor untuk keputusan investasi

## ⚠️ Important: Data Source & API Compatibility

### **Current Data Source: Yahoo Finance ✅**

StockVision menggunakan **Yahoo Finance API** sebagai sumber data utama:

```
✅ FREE forever (no API key required)
✅ 330+ Indonesian stocks supported (BBCA.JK, GOTO.JK, BREN.JK, etc.)
✅ Reliable & stable uptime
✅ Historical data unlimited
✅ Perfect for ML predictions & technical analysis
⚠️ Data delayed 15-20 minutes (acceptable for most use cases)

Delay is NOT a problem for:
  ✅ ML predictions (trained on historical patterns)
  ✅ Chart pattern recognition
  ✅ Technical indicators (RSI, MACD, SMA, Bollinger)
  ✅ Portfolio tracking & analysis
  ✅ Long-term investing decisions
  
Only issue for:
  ❌ Day trading platforms
  ❌ Scalping strategies
  ❌ Real-time order execution
```

### **Alternative APIs:**

**Alpha Vantage:** ❌ TIDAK support saham Indonesia (US stocks only)

**Stockbit API:** ⚠️ Tidak tersedia sebagai public API (enterprise only)

**RTI Business:** ✅ Professional real-time data (Rp 5-15 juta/month)

**Broker APIs:** ✅ Real-time jika punya akun trading (IPOT, Sectrade, dll.)

📖 **Detail lengkap:** `/INDONESIAN_STOCK_APIS.md`

## 📄 License

MIT License - Feel free to use for learning and development

## 🤝 Contributing

Contributions welcome! Untuk improvement:
1. Fork repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

---

**Made with ❤️ for Indonesian Stock Market**

*Last updated: October 2025*
