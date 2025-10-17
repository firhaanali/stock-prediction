import { useState, useEffect } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, Activity, BarChart3, Clock, DollarSign } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { ErrorDisplay } from './ErrorDisplay';
import { fetchStockQuote, fetchHistoricalData, formatIDR, type StockQuote, INDONESIAN_STOCKS } from '../utils/stockService';
import { generateMockTechnicalIndicators, type TechnicalIndicators as TechnicalIndicatorsType } from '../utils/alphaVantageService';
import { generateMockNewsSentiment, generateMockInsiderData, type NewsSentimentData, type InsiderData } from '../utils/insightSentryService';
import { TechnicalIndicators } from './TechnicalIndicators';
import { NewsSentiment } from './NewsSentiment';
import { NewsSentimentCard } from './NewsSentimentCard';
import { InsiderActivity } from './InsiderActivity';
import { AdvancedCandlestickChart } from './AdvancedCandlestickChart';
import { AddToWatchlistButton } from './AddToWatchlistButton';
import { BacktestingDashboard } from './BacktestingDashboard';
import { AdaptiveRefreshManager } from '../utils/adaptiveRefresh';
import { RefreshStatusIndicator } from './RefreshStatusIndicator';

interface StockDetailPageProps {
  stockCode: string;
  onBack: () => void;
}

interface IntradayData {
  time: string;
  price: number;
  volume: number;
}

interface OrderBookEntry {
  price: number;
  volume: number;
  total: number;
}

export function StockDetailPage({ stockCode, onBack }: StockDetailPageProps) {
  const [stockInfo, setStockInfo] = useState<StockQuote | null>(null);
  const [intradayData, setIntradayData] = useState<IntradayData[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<'1D' | '1W' | '1M' | '3M' | '1Y'>('1D');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [technicalIndicators, setTechnicalIndicators] = useState<TechnicalIndicatorsType | null>(null);
  const [indicatorsLoading, setIndicatorsLoading] = useState(false);
  const [newsSentiment, setNewsSentiment] = useState<NewsSentimentData | null>(null);
  const [insiderData, setInsiderData] = useState<InsiderData | null>(null);
  const [sentimentLoading, setSentimentLoading] = useState(false);
  const [priceUpdated, setPriceUpdated] = useState(false); // For pulse animation

  // Validate stockCode
  if (!stockCode || stockCode.trim() === '') {
    return (
      <ErrorDisplay
        title="Kode Saham Tidak Valid"
        message="Silakan pilih saham dari daftar yang tersedia."
        onBack={onBack}
      />
    );
  }

  // Generate orderbook data based on current price
  const generateOrderBook = (currentPrice: number) => {
    const spread = Math.max(25, Math.round(currentPrice * 0.002)); // 0.2% spread
    const midPrice = Math.round(currentPrice);
    
    const bid: OrderBookEntry[] = [];
    const ask: OrderBookEntry[] = [];
    
    // Generate 5 bid levels
    for (let i = 0; i < 5; i++) {
      const price = midPrice - (i * spread);
      const volume = Math.floor(100 + Math.random() * 300);
      const total = bid.reduce((sum, o) => sum + o.volume, 0) + volume;
      bid.push({ price, volume, total });
    }
    
    // Generate 5 ask levels
    for (let i = 0; i < 5; i++) {
      const price = midPrice + ((i + 1) * spread);
      const volume = Math.floor(100 + Math.random() * 300);
      const total = ask.reduce((sum, o) => sum + o.volume, 0) + volume;
      ask.push({ price, volume, total });
    }
    
    return { bid, ask };
  };

  const [orderBook, setOrderBook] = useState<{ bid: OrderBookEntry[]; ask: OrderBookEntry[] }>({
    bid: [],
    ask: [],
  });

  useEffect(() => {
    loadStockData();
    
    // ✅ Adaptive auto-refresh for stock price (like IHSG index)
    const refreshManager = new AdaptiveRefreshManager({
      onRefresh: async () => {
        // Only refresh price and orderbook, not full reload (untuk performance)
        try {
          const quote = await fetchStockQuote(stockCode, true); // ✅ Silent mode
          
          // Trigger pulse animation when price changes
          if (stockInfo && stockInfo.price !== quote.price) {
            setPriceUpdated(true);
            setTimeout(() => setPriceUpdated(false), 1000);
          }
          
          setStockInfo(quote);
          
          if (quote.price) {
            setOrderBook(generateOrderBook(quote.price));
          }
        } catch (err) {
          // ✅ Silent error handling - price stays same if refresh fails
        }
      },
      marketOpenInterval: 5000,    // 5 detik saat market buka (real-time!)
      marketClosedInterval: 30000, // 30 detik saat market tutup
      inactiveTabInterval: 60000,  // 60 detik saat tab tidak aktif
    });
    
    return () => refreshManager.stop();
  }, [stockCode, selectedPeriod]);

  const loadStockData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch stock quote
      const quote = await fetchStockQuote(stockCode);
      setStockInfo(quote);

      // Generate orderbook based on current price
      if (quote.price) {
        setOrderBook(generateOrderBook(quote.price));
        
        // Load technical indicators
        setIndicatorsLoading(true);
        try {
          // For now, use mock data. In production, uncomment the line below to use real Alpha Vantage data
          // const indicators = await fetchAllTechnicalIndicators(stockCode, quote.price);
          const indicators = generateMockTechnicalIndicators(quote.price);
          setTechnicalIndicators(indicators);
        } catch (err) {
          console.error('Failed to load technical indicators:', err);
          // Fallback to mock data
          setTechnicalIndicators(generateMockTechnicalIndicators(quote.price));
        } finally {
          setIndicatorsLoading(false);
        }

        // Load news sentiment and insider data
        setSentimentLoading(true);
        try {
          // Get stock name
          const stockInfo = INDONESIAN_STOCKS.find(s => s.symbol === stockCode);
          const stockName = stockInfo?.name || stockCode;
          
          // For now, use mock data. In production, uncomment the line below to use real InsightSentry data
          // const fundamentals = await fetchFundamentals(stockCode);
          const news = generateMockNewsSentiment(stockName);
          const insiders = generateMockInsiderData(stockName);
          
          setNewsSentiment(news);
          setInsiderData(insiders);
        } catch (err) {
          console.error('Failed to load sentiment data:', err);
        } finally {
          setSentimentLoading(false);
        }
      }

      // Fetch historical data based on period
      try {
        const days = selectedPeriod === '1D' ? 1 : selectedPeriod === '1W' ? 7 : selectedPeriod === '1M' ? 30 : selectedPeriod === '3M' ? 90 : 365;
        const historical = await fetchHistoricalData(stockCode, days);

        // Convert to intraday format
        const intraday: IntradayData[] = historical.map((item, index) => ({
          time: selectedPeriod === '1D' ? 
            `${9 + Math.floor(index / 4)}:${(index % 4) * 15 || '00'}` : 
            new Date(item.date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }),
          price: item.close,
          volume: item.volume || 0,
        }));

        setIntradayData(intraday);
      } catch (histErr) {
        console.error('Failed to load historical data:', histErr);
        // Generate fallback intraday data from current price
        const fallbackIntraday: IntradayData[] = Array.from({ length: 20 }, (_, i) => {
          const variance = (Math.random() - 0.5) * (quote.price * 0.02); // 2% variance
          return {
            time: selectedPeriod === '1D' ? 
              `${9 + Math.floor(i / 4)}:${(i % 4) * 15 || '00'}` : 
              `Day ${i + 1}`,
            price: quote.price + variance,
            volume: Math.floor(Math.random() * 1000000) + 500000,
          };
        });
        setIntradayData(fallbackIntraday);
      }
    } catch (err) {
      setError('Gagal memuat data saham');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatVolume = (vol: number | undefined) => {
    if (!vol || isNaN(vol)) return 'N/A';
    if (vol >= 1000000000) return `${(vol / 1000000000).toFixed(1)}B`;
    if (vol >= 1000000) return `${(vol / 1000000).toFixed(1)}M`;
    if (vol >= 1000) return `${(vol / 1000).toFixed(1)}K`;
    return vol.toString();
  };

  const formatNumber = (num: number | undefined) => {
    if (!num || isNaN(num)) return 'N/A';
    return num.toLocaleString('id-ID');
  };

  if (loading) {
    return (
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
        </div>
      </div>
    );
  }

  if (error || !stockInfo) {
    return (
      <ErrorDisplay
        title="Gagal Memuat Data Saham"
        message={error || 'Data saham tidak tersedia. Pastikan backend server berjalan dan coba lagi.'}
        onRetry={loadStockData}
        onBack={onBack}
      />
    );
  }

  const priceChange = stockInfo.change;
  const priceChangePercent = stockInfo.changePercent;
  const isPositive = priceChange >= 0;

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-8 space-y-6">
      {/* Back Button */}
      <Button onClick={onBack} variant="ghost" className="mb-2">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Kembali
      </Button>

      {/* Stock Header */}
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-slate-900">{stockInfo.symbol}</h1>
                <div className={`px-3 py-1 rounded-lg flex items-center gap-1.5 ${
                  isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}>
                  {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span className="text-sm">{isPositive ? '+' : ''}{priceChange.toFixed(0)}</span>
                  <span className="text-sm">({isPositive ? '+' : ''}{priceChangePercent.toFixed(2)}%)</span>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4">{stockInfo.name}</p>
              
              <div className="space-y-2">
                <div className="flex items-baseline gap-3">
                  <span className={`text-4xl text-primary-heading transition-all duration-300 ${
                    priceUpdated ? 'scale-110 text-indigo-600 dark:text-indigo-400' : ''
                  }`}>
                    {formatIDR(stockInfo.price)}
                  </span>
                  <RefreshStatusIndicator showFullStatus={false} />
                </div>
                <span className="text-sm text-secondary-body">
                  {new Date().toLocaleString('id-ID', { 
                    weekday: 'short', 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              {(['1D', '1W', '1M', '3M', '1Y'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                    selectedPeriod === period
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column - Chart & Stats */}
        <div className="xl:col-span-2 space-y-6">
          {/* Advanced Candlestick Chart */}
          <AdvancedCandlestickChart stockCode={stockCode} height={500} />

          {/* Key Statistics */}
          <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <h3 className="text-slate-900">Statistik Utama</h3>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-card bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4 border-slate-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">Open</p>
                <p className="text-slate-900">{stockInfo.open ? formatIDR(stockInfo.open) : 'N/A'}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-indigo-50 to-purple-50/50 rounded-xl p-4 border-indigo-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">High</p>
                <p className="text-emerald-700">{stockInfo.high ? formatIDR(stockInfo.high) : 'N/A'}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-rose-50 to-red-50/50 rounded-xl p-4 border-rose-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">Low</p>
                <p className="text-rose-700">{stockInfo.low ? formatIDR(stockInfo.low) : 'N/A'}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4 border-slate-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">Prev Close</p>
                <p className="text-slate-900">{stockInfo.previousClose ? formatIDR(stockInfo.previousClose) : 'N/A'}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-cyan-50 to-blue-50/50 rounded-xl p-4 border-cyan-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">Volume</p>
                <p className="text-cyan-700">{formatVolume(stockInfo.volume)}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-amber-50 to-orange-50/50 rounded-xl p-4 border-amber-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">Avg Volume</p>
                <p className="text-amber-700">{formatVolume(stockInfo.averageVolume)}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-purple-50 to-indigo-50/50 rounded-xl p-4 border-purple-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">Market Cap</p>
                <p className="text-purple-700">{formatVolume(stockInfo.marketCap)}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-emerald-50 to-teal-50/50 rounded-xl p-4 border-emerald-200/40">
                <p className="text-xs text-slate-600 mb-1 uppercase tracking-wider">52W Range</p>
                <p className="text-emerald-700 text-sm">
                  {stockInfo.fiftyTwoWeekLow && stockInfo.fiftyTwoWeekHigh 
                    ? `${formatIDR(stockInfo.fiftyTwoWeekLow)} - ${formatIDR(stockInfo.fiftyTwoWeekHigh)}`
                    : 'N/A'}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column - Order Book, News, Insider, Technical */}
        <div className="space-y-6">
          {/* Order Book */}
          <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="w-5 h-5 text-indigo-600" />
              <h3 className="text-slate-900">Order Book</h3>
            </div>

            {/* Header */}
            <div className="grid grid-cols-3 gap-2 mb-3 pb-2 border-b border-slate-200">
              <p className="text-xs text-slate-600 uppercase tracking-wider">Price</p>
              <p className="text-xs text-slate-600 uppercase tracking-wider text-right">Volume</p>
              <p className="text-xs text-slate-600 uppercase tracking-wider text-right">Total</p>
            </div>

            {/* Ask Orders (Sell) */}
            <div className="space-y-1 mb-4">
              {[...orderBook.ask].reverse().map((order, index) => (
                <div 
                  key={`ask-${index}`}
                  className="grid grid-cols-3 gap-2 relative rounded-lg overflow-hidden group hover:bg-rose-50/50 transition-colors"
                >
                  <div 
                    className="absolute inset-0 bg-rose-100/40" 
                    style={{ 
                      width: orderBook.ask.length > 0 
                        ? `${(order.volume / Math.max(...orderBook.ask.map(o => o.volume))) * 100}%` 
                        : '0%'
                    }}
                  />
                  <p className="text-sm text-rose-600 relative z-10 py-1">{formatNumber(order.price)}</p>
                  <p className="text-sm text-slate-700 relative z-10 text-right py-1">{order.volume}</p>
                  <p className="text-sm text-slate-500 relative z-10 text-right py-1">{order.total}</p>
                </div>
              ))}
            </div>

            {/* Current Price Separator */}
            <div className={`flex items-center justify-center gap-2 py-3 my-3 rounded-lg ${
              isPositive ? 'bg-emerald-50' : 'bg-rose-50'
            }`}>
              <span className={`text-lg ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                {formatIDR(stockInfo.price)}
              </span>
              {isPositive ? <TrendingUp className="w-5 h-5 text-emerald-600" /> : <TrendingDown className="w-5 h-5 text-rose-600" />}
            </div>

            {/* Bid Orders (Buy) */}
            <div className="space-y-1">
              {orderBook.bid.map((order, index) => (
                <div 
                  key={`bid-${index}`}
                  className="grid grid-cols-3 gap-2 relative rounded-lg overflow-hidden group hover:bg-emerald-50/50 transition-colors"
                >
                  <div 
                    className="absolute inset-0 bg-emerald-100/40" 
                    style={{ 
                      width: orderBook.bid.length > 0 
                        ? `${(order.volume / Math.max(...orderBook.bid.map(o => o.volume))) * 100}%` 
                        : '0%'
                    }}
                  />
                  <p className="text-sm text-emerald-600 relative z-10 py-1">{formatNumber(order.price)}</p>
                  <p className="text-sm text-slate-700 relative z-10 text-right py-1">{order.volume}</p>
                  <p className="text-sm text-slate-500 relative z-10 text-right py-1">{order.total}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Trading Info */}
          <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-indigo-600" />
              <h3 className="text-slate-900">Info Trading</h3>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-sm text-slate-600">Bid</span>
                <span className="text-sm text-emerald-600">{orderBook.bid[0]?.price ? formatIDR(orderBook.bid[0].price) : 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-sm text-slate-600">Ask</span>
                <span className="text-sm text-rose-600">{orderBook.ask[0]?.price ? formatIDR(orderBook.ask[0].price) : 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-sm text-slate-600">Spread</span>
                <span className="text-sm text-slate-900">
                  {orderBook.ask[0]?.price && orderBook.bid[0]?.price 
                    ? formatIDR(orderBook.ask[0].price - orderBook.bid[0].price)
                    : 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-slate-600">Total Bid Vol</span>
                <span className="text-sm text-slate-900">
                  {formatNumber(orderBook.bid.reduce((sum, o) => sum + (o.volume || 0), 0))}
                </span>
              </div>
            </div>
          </Card>

          {/* Enhanced News Sentiment Analysis */}
          <NewsSentimentCard symbol={stockCode} />

          {/* Insider Activity */}
          <InsiderActivity
            data={insiderData}
            loading={sentimentLoading}
            stockName={stockInfo.name}
          />

          {/* Technical Indicators */}
          <TechnicalIndicators 
            indicators={technicalIndicators}
            loading={indicatorsLoading}
          />
        </div>
      </div>

      {/* Backtesting & Performance Section */}
      <div className="mt-8">
        <h2 className="text-slate-900 dark:text-slate-100 mb-4">Model Performance & Backtesting</h2>
        <BacktestingDashboard symbol={stockCode} />
      </div>
    </div>
  );
}
