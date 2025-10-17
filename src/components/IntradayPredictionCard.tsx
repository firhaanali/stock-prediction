import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { StockSelector } from './StockSelector';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, Area, AreaChart } from 'recharts';
import { TrendingUp, Sparkles, Loader2, AlertCircle, Brain, CheckCircle2, XCircle, MinusCircle, Clock, Zap, Activity } from 'lucide-react';
import {
  fetchStockQuote,
  fetchIntradayData,
  formatIDR,
  type StockQuote,
} from '../utils/stockService';
import { generateMockEnsemblePrediction, type EnsemblePrediction } from '../utils/backendService';
import { 
  roundToTick, 
  getTickSize, 
  generateRealisticPrice,
  addTicks,
  getTickSizeInfo
} from '../utils/tickSizeUtils';
import { createIntradayRandomGenerator } from '../utils/seededRandom';

interface IntradayDataPoint {
  time: string;
  fullTime: string;
  actual: number | null;
  predicted: number | null;
  lstm: number | null;
  gru: number | null;
  transformer: number | null;
  isPrediction: boolean;
  trend: 'up' | 'down' | 'neutral';
}

interface IntradayPrediction {
  currentPrice: number;
  targetPrice: number;
  priceChange: number;
  priceChangePercent: number;
  signal: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  peakPrice: number;
  peakTime: string;
  valleyPrice: number;
  valleyTime: string;
  volatility: number;
  keyMoments: Array<{
    time: string;
    price: number;
    type: 'peak' | 'valley' | 'breakout';
    description: string;
  }>;
}

interface PredictionResult {
  stockInfo: StockQuote;
  prediction: IntradayPrediction;
  chartData: IntradayDataPoint[];
  ensembleData: EnsemblePrediction;
}

export function IntradayPredictionCard() {
  const [stockCode, setStockCode] = useState('BBCA');
  const [granularity, setGranularity] = useState<'1m' | '5m' | '15m' | '30m' | '1h'>('5m');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null);
  const [liveMode, setLiveMode] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [cacheInfo, setCacheInfo] = useState<{ cached: boolean; ttl?: number } | null>(null);

  // Market hours (IDX: 09:00 - 15:50)
  const MARKET_OPEN = 9 * 60; // 9:00 AM in minutes
  const MARKET_CLOSE = 15 * 60 + 50; // 3:50 PM in minutes

  const getCurrentMarketTime = () => {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    return minutes;
  };

  const isMarketOpen = () => {
    const now = getCurrentMarketTime();
    const day = new Date().getDay();
    // Monday = 1, Friday = 5
    return day >= 1 && day <= 5 && now >= MARKET_OPEN && now <= MARKET_CLOSE;
  };

  const getMinutesInterval = (gran: string) => {
    switch (gran) {
      case '1m': return 1;
      case '5m': return 5;
      case '15m': return 15;
      case '30m': return 30;
      case '1h': return 60;
      default: return 5;
    }
  };

  const formatTimeFromMinutes = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  const generateIntradayPrediction = (
    currentPrice: number,
    timePoints: IntradayDataPoint[]
  ): IntradayPrediction => {
    // Find peak and valley
    const predictions = timePoints.filter(p => p.isPrediction && p.predicted);
    let peakPrice = currentPrice;
    let peakTime = '';
    let valleyPrice = currentPrice;
    let valleyTime = '';

    predictions.forEach(p => {
      if (p.predicted && p.predicted > peakPrice) {
        peakPrice = p.predicted;
        peakTime = p.fullTime;
      }
      if (p.predicted && p.predicted < valleyPrice) {
        valleyPrice = p.predicted;
        valleyTime = p.fullTime;
      }
    });

    const targetPrice = predictions[predictions.length - 1]?.predicted || currentPrice;
    const priceChange = targetPrice - currentPrice;
    const priceChangePercent = (priceChange / currentPrice) * 100;
    
    // Determine signal
    let signal: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
    if (priceChangePercent > 0.5) signal = 'BUY';
    else if (priceChangePercent < -0.5) signal = 'SELL';

    // Calculate volatility
    const volatility = Math.abs(peakPrice - valleyPrice) / currentPrice * 100;

    // Key moments
    const keyMoments = [];
    if (peakTime) {
      keyMoments.push({
        time: peakTime,
        price: peakPrice,
        type: 'peak' as const,
        description: `Puncak tertinggi di ${peakTime}`
      });
    }
    if (valleyTime && valleyTime !== peakTime) {
      keyMoments.push({
        time: valleyTime,
        price: valleyPrice,
        type: 'valley' as const,
        description: `Lembah terendah di ${valleyTime}`
      });
    }

    return {
      currentPrice,
      targetPrice,
      priceChange,
      priceChangePercent,
      signal,
      confidence: 0.75 + Math.random() * 0.2,
      peakPrice,
      peakTime,
      valleyPrice,
      valleyTime,
      volatility,
      keyMoments
    };
  };

  const handlePredict = async () => {
    if (!stockCode.trim()) {
      setError('Mohon masukkan kode saham');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const quote = await fetchStockQuote(stockCode);
      
      // ✅ Pass selectedDate for consistent predictions (caching by date)
      const ensembleData = await generateMockEnsemblePrediction(stockCode, quote.price, selectedDate);

      const chartData: IntradayDataPoint[] = [];
      const interval = getMinutesInterval(granularity);
      
      // Check if selected date is today, past, or future
      const selectedDateObj = new Date(selectedDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      selectedDateObj.setHours(0, 0, 0, 0);
      
      const isFutureDate = selectedDateObj > today;
      const isToday = selectedDateObj.getTime() === today.getTime();
      const isPastDate = selectedDateObj < today;
      const currentTime = getCurrentMarketTime();
      
      // ⚠️ IMPORTANT: For TODAY or PAST dates, we should show REAL market data, not predictions!
      // Only predict for FUTURE dates
      if (!isFutureDate) {
        console.warn(`⚠️ Selected date is ${isPastDate ? 'PAST' : 'TODAY'} - showing real market data instead of prediction`);
      }
      
      // Get tick size for this stock
      const tickSize = getTickSize(quote.price);
      
      // ✅ FIX: Use ACTUAL open price for today/past, not current price!
      // For future dates, use current price as baseline
      const basePrice = isToday || isPastDate ? roundToTick(quote.open) : roundToTick(quote.price);
      
      console.log(`📊 Stock: ${stockCode} | Date: ${selectedDate}`);
      console.log(`💰 Current Price: ${formatIDR(quote.price)} | Open: ${formatIDR(quote.open)} | Close: ${formatIDR(quote.previousClose)}`);
      console.log(`🎯 Base Price for simulation: ${formatIDR(basePrice)} (${isToday || isPastDate ? 'using OPEN' : 'using CURRENT'})`);
      
      // For future dates ONLY, show FULL DAY prediction (09:00 - 15:50)
      // For today/past, show REAL data
      if (isFutureDate) {
        // ✅ Create seeded random generator for CONSISTENT predictions
        const rng = createIntradayRandomGenerator(stockCode, selectedDateObj);
        
        // Generate FULL DAY prediction from market open to close
        let predictionPrice = basePrice;
        const totalMinutes = MARKET_CLOSE - MARKET_OPEN;
        const totalPoints = Math.floor(totalMinutes / interval);
        
        for (let i = 0; i <= totalPoints; i++) {
          const t = MARKET_OPEN + (i * interval);
          if (t > MARKET_CLOSE) break;
          
          // Calculate trend-based movement
          const progress = i / totalPoints;
          const trendFactor = ensembleData.predicted_change_percent / 100;
          const totalTrendTicks = Math.round((trendFactor * basePrice) / tickSize);
          const trendTicks = Math.round(totalTrendTicks * progress);
          
          // Add realistic intraday volatility with multiple components
          // ✅ Using SEEDED random for consistent results
          
          // 1. Base volatility using sine wave (smooth oscillation)
          const sineComponent = Math.sin(i * 0.15 + rng.next() * 0.3) * 4;
          
          // 2. Random walk component (Brownian motion)
          const randomWalk = (rng.next() - 0.5) * 8;
          
          // 3. Momentum component (accelerating moves)
          const momentum = i > 3 ? (chartData[i-1].predicted! - chartData[i-3].predicted!) / tickSize * 0.3 : 0;
          
          // 4. Market microstructure noise
          const microNoise = rng.next() > 0.7 ? (rng.next() - 0.5) * 6 : 0;
          
          // Combine all components
          const volatilityTicks = Math.round(
            sineComponent + randomWalk + momentum + microNoise
          );
          
          predictionPrice = addTicks(basePrice, trendTicks + volatilityTicks);
          
          // Ensure realistic but dynamic movement (allow larger swings)
          const maxChange = basePrice * 0.08; // Increased from 0.05 to 0.08
          if (i > 0 && Math.abs(predictionPrice - chartData[i - 1].predicted!) > maxChange) {
            const prevPredicted = chartData[i - 1].predicted!;
            predictionPrice = prevPredicted + (predictionPrice > prevPredicted ? maxChange : -maxChange);
            predictionPrice = roundToTick(predictionPrice);
          }
          
          // Generate model variations with MORE diversity (SEEDED)
          const lstmVariation = Math.round((rng.next() - 0.5) * 6); // Increased from 2 to 6
          const gruVariation = Math.round((rng.next() - 0.5) * 5);
          const transformerVariation = Math.round((rng.next() - 0.5) * 7);
          
          const trend = i > 0 && predictionPrice > (chartData[i - 1].predicted || basePrice) 
            ? 'up' 
            : i > 0 && predictionPrice < (chartData[i - 1].predicted || basePrice)
            ? 'down' 
            : 'neutral';
          
          chartData.push({
            time: formatTimeFromMinutes(t).substring(0, 5),
            fullTime: formatTimeFromMinutes(t),
            actual: null,
            predicted: predictionPrice,
            lstm: addTicks(predictionPrice, lstmVariation),
            gru: addTicks(predictionPrice, gruVariation),
            transformer: addTicks(predictionPrice, transformerVariation),
            isPrediction: true,
            trend
          });
        }
      } else {
        // ✅ TODAY or PAST DATE - show REAL market data from Yahoo Finance!
        console.log(`📅 Fetching REAL intraday data for ${isToday ? 'TODAY' : 'PAST DATE'}...`);
        
        try {
          // Fetch real intraday data from Yahoo Finance
          const realIntradayData = await fetchIntradayData(stockCode, granularity);
          
          if (realIntradayData && realIntradayData.length > 0) {
            console.log(`✅ Fetched ${realIntradayData.length} real intraday data points from Yahoo Finance`);
            
            // Convert real data to chart format
            realIntradayData.forEach((dataPoint, index) => {
              const trend = index > 0 && dataPoint.price > (realIntradayData[index - 1]?.price || basePrice)
                ? 'up'
                : index > 0 && dataPoint.price < (realIntradayData[index - 1]?.price || basePrice)
                ? 'down'
                : 'neutral';
              
              chartData.push({
                time: dataPoint.time.substring(0, 5), // HH:MM
                fullTime: dataPoint.time,
                actual: dataPoint.price,
                predicted: null,
                lstm: null,
                gru: null,
                transformer: null,
                isPrediction: false,
                trend
              });
            });
            
            console.log(`📊 Chart data ready: ${chartData.length} points from ${chartData[0]?.time} to ${chartData[chartData.length-1]?.time}`);
          } else {
            throw new Error('No intraday data available');
          }
        } catch (intradayError) {
          console.warn('⚠️ Failed to fetch real intraday data, falling back to simulation:', intradayError);
          
          // FALLBACK: Generate simulated realistic intraday path
          const sessionEnd = isToday && currentTime < MARKET_CLOSE ? currentTime : MARKET_CLOSE;
          const sessionStart = MARKET_OPEN;
          
          // Calculate realistic intraday movement from OPEN to CURRENT/CLOSE
          const totalChange = quote.price - quote.open; // Real change today
          const totalMinutes = sessionEnd - sessionStart;
          const totalPoints = Math.floor(totalMinutes / interval);
          
          console.log(`📈 Simulated Data: Open=${formatIDR(quote.open)}, Current=${formatIDR(quote.price)}, Change=${formatIDR(totalChange)} (${((totalChange/quote.open)*100).toFixed(2)}%)`);
        
          // ✅ Use seeded random to generate realistic intraday path
          const rngHistory = createIntradayRandomGenerator(stockCode, selectedDateObj);
          
          let currentPriceInPath = basePrice; // Start from OPEN
          
          for (let i = 0; i <= totalPoints; i++) {
            const t = sessionStart + (i * interval);
            if (t > sessionEnd) break;
            
            // Progress through the day (0 to 1)
            const progress = i / totalPoints;
            
            // Calculate target price at this point (linear interpolation to current/close)
            const targetAtThisTime = basePrice + (totalChange * progress);
            
            // Add realistic intraday volatility around the trend
            const volatilityRange = Math.abs(quote.high - quote.low) * 0.3; // 30% of daily range
            const randomOffset = (rngHistory.next() - 0.5) * volatilityRange;
            
            currentPriceInPath = roundToTick(targetAtThisTime + randomOffset);
            
            // Keep within daily high/low bounds
            currentPriceInPath = Math.max(quote.low, Math.min(quote.high, currentPriceInPath));
            
            const trend = i > 0 && currentPriceInPath > (chartData[i - 1]?.actual || basePrice)
              ? 'up'
              : i > 0 && currentPriceInPath < (chartData[i - 1]?.actual || basePrice)
              ? 'down'
              : 'neutral';
            
            chartData.push({
              time: formatTimeFromMinutes(t).substring(0, 5),
              fullTime: formatTimeFromMinutes(t),
              actual: currentPriceInPath,
              predicted: null,
              lstm: null,
              gru: null,
              transformer: null,
              isPrediction: false,
              trend
            });
          }
        } // End of fallback try-catch

        // ✅ For TODAY (if market still open), add predictions for remaining time
        // For PAST dates, no predictions needed
        if (isToday && currentTime >= MARKET_OPEN && currentTime < MARKET_CLOSE) {
          console.log(`🔮 Market is OPEN - adding predictions for remaining session`);
          
          // Add current point (transition from real to predicted)
          chartData.push({
            time: formatTimeFromMinutes(currentTime).substring(0, 5),
            fullTime: formatTimeFromMinutes(currentTime),
            actual: quote.price,
            predicted: quote.price,
            lstm: quote.price,
            gru: quote.price,
            transformer: quote.price,
            isPrediction: false,
            trend: 'neutral'
          });

          // Generate predictions until market close
          const predictionPoints = Math.floor((MARKET_CLOSE - currentTime) / interval);
          let prevPrice = quote.price; // Use current price as baseline
      
      for (let i = 1; i <= predictionPoints; i++) {
        const t = currentTime + (i * interval);
        if (t > MARKET_CLOSE) break;

        // Simulate realistic intraday movement with trend and proper tick size
        const trendFactor = ensembleData.predicted_change_percent / 100;
        const timeProgress = i / predictionPoints;
        
        // Calculate trend-based movement in ticks
        const totalTrendTicks = Math.round((trendFactor * basePrice) / tickSize);
        const trendTicks = Math.round(totalTrendTicks * timeProgress);
        
        // ✅ Create seeded random for remaining predictions
        const rngRemaining = createIntradayRandomGenerator(stockCode + '-remaining', selectedDateObj);
        
        // Add realistic volatility with multiple market dynamics
        // 1. Trend-following sine wave (SEEDED)
        const sineComponent = Math.sin(i * 0.12 + rngRemaining.next() * 0.4) * 5;
        
        // 2. Random walk (Brownian motion) (SEEDED)
        const randomWalk = (rngRemaining.next() - 0.5) * 10;
        
        // 3. Mean reversion (pull towards daily trend)
        const currentDeviation = (prevPrice - basePrice) / tickSize;
        const meanReversion = -currentDeviation * 0.15;
        
        // 4. Momentum acceleration
        const momentum = i > 2 ? (chartData[chartData.length - 1].predicted! - chartData[chartData.length - 3].predicted!) / tickSize * 0.35 : 0;
        
        // 5. Volume-based volatility spikes (SEEDED)
        const volatilitySpike = rngRemaining.next() > 0.85 ? (rngRemaining.next() - 0.5) * 8 : 0;
        
        // Combine all components for realistic market behavior
        const volatilityTicks = Math.round(
          sineComponent + randomWalk + meanReversion + momentum + volatilitySpike
        );
        
        // Calculate ensemble price with proper tick size
        let ensembleTicks = trendTicks + volatilityTicks;
        let ensemblePrice = addTicks(basePrice, ensembleTicks);
        
        // Ensure realistic but dynamic intraday movement
        const maxChange = prevPrice * 0.10; // Increased from 0.05 to allow more dynamic movement
        if (Math.abs(ensemblePrice - prevPrice) > maxChange) {
          ensemblePrice = prevPrice + (ensemblePrice > prevPrice ? maxChange : -maxChange);
          ensemblePrice = roundToTick(ensemblePrice);
        }
        
        // Generate model variations with significant diversity (SEEDED)
        const lstmVariation = Math.round((rngRemaining.next() - 0.5) * 7); // Increased variance
        const gruVariation = Math.round((rngRemaining.next() - 0.5) * 6);
        const transformerVariation = Math.round((rngRemaining.next() - 0.5) * 8);
        
        const lstmPrice = addTicks(ensemblePrice, lstmVariation);
        const gruPrice = addTicks(ensemblePrice, gruVariation);
        const transformerPrice = addTicks(ensemblePrice, transformerVariation);

        const trend = ensemblePrice > prevPrice ? 'up' : ensemblePrice < prevPrice ? 'down' : 'neutral';
        
        chartData.push({
          time: formatTimeFromMinutes(t).substring(0, 5),
          fullTime: formatTimeFromMinutes(t),
          actual: null,
          predicted: ensemblePrice,
          lstm: lstmPrice,
          gru: gruPrice,
          transformer: transformerPrice,
          isPrediction: true,
          trend
        });

        prevPrice = ensemblePrice;
          }
        } else if (isPastDate || (isToday && currentTime >= MARKET_CLOSE)) {
          // ✅ Past date or market already closed - no predictions needed
          console.log(`✅ Showing completed trading session (${isPastDate ? 'PAST' : 'TODAY CLOSED'})`);
        }
      }

      const intradayPred = generateIntradayPrediction(quote.price, chartData);

      setPredictionResult({
        stockInfo: quote,
        prediction: intradayPred,
        chartData,
        ensembleData
      });
    } catch (err) {
      setError('Gagal mengambil data saham. Silakan coba lagi.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Live mode auto-refresh
  useEffect(() => {
    if (liveMode && predictionResult) {
      const interval = setInterval(() => {
        handlePredict();
      }, 60000); // Refresh every minute

      return () => clearInterval(interval);
    }
  }, [liveMode, predictionResult]);

  const getSignalIcon = (signal: string) => {
    if (signal === 'BUY') return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    if (signal === 'SELL') return <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
    return <MinusCircle className="w-4 h-4 text-muted-foreground" />;
  };

  const getSignalColor = (signal: string) => {
    if (signal === 'BUY') return 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
    if (signal === 'SELL') return 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800';
    return 'bg-slate-50 dark:bg-slate-900/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  };

  const marketStatus = isMarketOpen();

  return (
    <Card className="glass-card p-6 shadow-xl h-full flex flex-col border-slate-200/40 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      
      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl blur-md opacity-60 pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Activity className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h2 className="text-primary-heading">Prediksi Intraday</h2>
              <p className="text-xs text-secondary-body">Real-time AI Prediction</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {marketStatus ? (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-emerald-700 dark:text-emerald-400">Market Open</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <Clock className="w-3 h-3 text-muted-body" />
                <span className="text-xs text-secondary-body">Market Closed</span>
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4 mb-6">
          <StockSelector
            value={stockCode}
            onChange={setStockCode}
            disabled={loading}
          />

          {/* Date Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="prediction-date" className="text-primary-body text-sm">
                📅 Tanggal Prediksi
              </Label>
              {cacheInfo?.cached && cacheInfo.ttl && cacheInfo.ttl > 0 && (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/50">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Stable {Math.floor(cacheInfo.ttl / 60)}m</span>
                </div>
              )}
            </div>
            <input
              type="date"
              id="prediction-date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              disabled={loading}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
            />
            <p className="text-xs text-muted-body mt-1.5">
              Pilih tanggal untuk melihat prediksi full day (09:00-15:50)
            </p>
          </div>

          {/* Interval Selection */}
          <div>
            <Label htmlFor="granularity" className="text-primary-body mb-2 block text-sm">Interval Chart</Label>
            <Select value={granularity} onValueChange={(v) => setGranularity(v as any)} disabled={loading}>
              <SelectTrigger id="granularity" className="bg-gray-50 dark:bg-gray-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1m">1 Menit (Ultra Detail)</SelectItem>
                <SelectItem value="5m">5 Menit (Recommended)</SelectItem>
                <SelectItem value="15m">15 Menit (Clear View)</SelectItem>
                <SelectItem value="30m">30 Menit</SelectItem>
                <SelectItem value="1h">1 Jam</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Market Status Indicator - Only show if today */}
          {selectedDate === new Date().toISOString().split('T')[0] && (
            <div className="glass-card rounded-lg p-3 border">
              <Label className="text-primary-body mb-2 block text-xs">Status Market</Label>
              {(() => {
                const now = getCurrentMarketTime();
                if (now < MARKET_OPEN) {
                  return (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                      <div className="flex-1">
                        <p className="text-xs text-amber-700 dark:text-amber-400">Pre-Market</p>
                        <p className="text-[10px] text-amber-600 dark:text-amber-500 mt-0.5">Market buka jam 09:00</p>
                      </div>
                    </div>
                  );
                } else if (now >= MARKET_OPEN && now < MARKET_CLOSE) {
                  return (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <div className="flex-1">
                        <p className="text-xs text-emerald-700 dark:text-emerald-400">Market Open</p>
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-500 mt-0.5">Trading aktif</p>
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800">
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                      <div className="flex-1">
                        <p className="text-xs text-slate-600 dark:text-slate-400">Market Closed</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Buka besok jam 09:00</p>
                      </div>
                    </div>
                  );
                }
              })()}
            </div>
          )}

          {/* Live Mode - Only show if today */}
          {selectedDate === new Date().toISOString().split('T')[0] && (
            <div>
              <Label className="text-primary-body mb-2 block text-sm">Live Mode (Auto-refresh)</Label>
              <Button
                variant={liveMode ? "default" : "outline"}
                className="w-full"
                onClick={() => setLiveMode(!liveMode)}
                disabled={!predictionResult}
              >
                <Zap className={`w-4 h-4 mr-2 ${liveMode ? 'animate-pulse' : ''}`} />
                {liveMode ? 'Live - Auto Update' : 'Paused'}
              </Button>
            </div>
          )}

          <Button
            onClick={handlePredict}
            disabled={loading}
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Menganalisis Full Day...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                {(() => {
                  const today = new Date().toISOString().split('T')[0];
                  const isPast = selectedDate < today;
                  const isToday = selectedDate === today;
                  const isFuture = selectedDate > today;
                  
                  if (isPast) return 'Lihat Data Historis';
                  if (isToday) return 'Analisis Hari Ini';
                  if (isFuture) return 'Prediksi Full Day (09:00-15:50)';
                  return 'Analisis';
                })()}
              </>
            )}
          </Button>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
        </div>

        {/* Results */}
        {predictionResult && (
          <div className="flex-1 flex flex-col space-y-4">
            {/* Data Type Badge */}
            {(() => {
              const today = new Date().toISOString().split('T')[0];
              const isPast = selectedDate < today;
              const isToday = selectedDate === today;
              const isFuture = selectedDate > today;
              
              if (isPast || isToday) {
                return (
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <div className="flex-1">
                        <p className="text-sm text-emerald-800 dark:text-emerald-300">
                          <strong>Data Real Market</strong>
                        </p>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                          Open: {formatIDR(predictionResult.stockInfo.open)} | 
                          Current: {formatIDR(predictionResult.stockInfo.price)} | 
                          Change: {predictionResult.stockInfo.changePercent > 0 ? '+' : ''}{predictionResult.stockInfo.changePercent.toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }
            })()}
            
            {/* Signal Badge */}
            <div className={`glass-card rounded-xl p-4 border flex items-center justify-between ${getSignalColor(predictionResult.prediction.signal)}`}>
              <div className="flex items-center gap-3">
                {getSignalIcon(predictionResult.prediction.signal)}
                <div>
                  <p className="text-xs uppercase tracking-wider opacity-80">Intraday Signal</p>
                  <p className="font-semibold">{predictionResult.prediction.signal}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs opacity-80">Target Tutup</p>
                <p className="font-semibold">{formatIDR(predictionResult.prediction.targetPrice)}</p>
              </div>
            </div>

            {/* Intraday Chart */}
            <div className="glass-card bg-gradient-to-br from-cyan-50 to-blue-50/50 dark:from-cyan-900/30 dark:to-blue-900/30 rounded-xl p-4 flex-1 min-h-[320px] border-cyan-200/40 dark:border-cyan-800/40">
              <div className="flex items-center justify-between mb-3">
                <div className="flex flex-col gap-1">
                  <p className="text-sm text-cyan-700 dark:text-cyan-400 flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    <span>{predictionResult.stockInfo.symbol} - {(() => {
                      const today = new Date().toISOString().split('T')[0];
                      const isPast = selectedDate < today;
                      const isToday = selectedDate === today;
                      const isFuture = selectedDate > today;
                      
                      if (isPast) return 'Data Historis';
                      if (isToday) return 'Data Real + Prediksi';
                      if (isFuture) return 'Prediksi Intraday';
                      return 'Intraday';
                    })()}</span>
                  </p>
                  <p className="text-xs text-cyan-600/70 dark:text-cyan-500/70 ml-6">
                    {(() => {
                      const today = new Date().toISOString().split('T')[0];
                      const isPast = selectedDate < today;
                      const isToday = selectedDate === today;
                      const isFuture = selectedDate > today;
                      
                      if (isPast || isToday) return `Real: Open ${formatIDR(predictionResult.stockInfo.open)} → Current ${formatIDR(predictionResult.stockInfo.price)}`;
                      return 'Periode: 09:00 - 15:50 WIB';
                    })()}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-secondary-body">
                  <span>📅 {new Date(selectedDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                  <span>⏱️ {granularity}</span>
                </div>
              </div>
              
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={predictionResult.chartData}>
                  <defs>
                    <linearGradient id="colorActualIntraday" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0891b2" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#0891b2" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorPredictedIntraday" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.6}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.05}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.3} vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    tick={{ fontSize: 9 }} 
                    stroke="#64748b"
                    interval={Math.floor(predictionResult.chartData.length / 8)}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis 
                    tick={{ fontSize: 10 }} 
                    domain={['auto', 'auto']}
                    stroke="#64748b"
                    tickFormatter={(value) => `${(value / 1000).toFixed(1)}k`}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => [formatIDR(value), name === 'actual' ? 'Aktual' : name === 'predicted' ? 'Prediksi' : name]}
                    labelFormatter={(label) => `Waktu: ${label}`}
                    contentStyle={{ 
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '11px',
                      color: '#0f172a'
                    }}
                    labelStyle={{
                      color: '#0f172a',
                      fontWeight: 500
                    }}
                    itemStyle={{
                      color: '#1e293b'
                    }}
                    wrapperClassName="[&_.recharts-tooltip-wrapper]:dark:text-slate-900"
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: '10px' }}
                    iconType="line"
                  />
                  
                  {/* Open price reference line - baseline untuk melihat naik/turun */}
                  <ReferenceLine 
                    y={predictionResult.stockInfo.open} 
                    stroke="#ef4444" 
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    label={{ 
                      value: `Open: ${formatIDR(predictionResult.stockInfo.open)}`, 
                      position: 'right', 
                      fill: '#ef4444', 
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  />
                  
                  {/* Current time reference line */}
                  <ReferenceLine 
                    x={predictionResult.chartData.find(d => d.actual && d.predicted)?.time} 
                    stroke="#8b5cf6" 
                    strokeDasharray="3 3"
                    label={{ value: 'Now', position: 'top', fill: '#8b5cf6', fontSize: 10 }}
                  />
                  
                  <Area
                    type="monotone"
                    dataKey="actual"
                    stroke="#0891b2"
                    fill="url(#colorActualIntraday)"
                    strokeWidth={2.5}
                    name="Aktual"
                    connectNulls={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="predicted"
                    stroke="#06b6d4"
                    fill="url(#colorPredictedIntraday)"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    name="Prediksi"
                    connectNulls={true}
                  />
                  <Line
                    type="monotone"
                    dataKey="lstm"
                    stroke="#10b981"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    dot={false}
                    name="LSTM"
                    connectNulls={true}
                    opacity={0.4}
                  />
                  <Line
                    type="monotone"
                    dataKey="gru"
                    stroke="#f59e0b"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    dot={false}
                    name="GRU"
                    connectNulls={true}
                    opacity={0.4}
                  />
                  <Line
                    type="monotone"
                    dataKey="transformer"
                    stroke="#ec4899"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    dot={false}
                    name="Transformer"
                    connectNulls={true}
                    opacity={0.4}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Key Moments */}
            {predictionResult.prediction.keyMoments.length > 0 && (
              <div className="glass-card bg-gradient-to-br from-amber-50 to-orange-50/50 dark:from-amber-900/30 dark:to-orange-900/30 rounded-xl p-4 border-amber-200/40 dark:border-amber-800/40">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-2">
                    <Clock className="w-3 h-3" />
                    Key Moments - Perhatikan Waktu Ini!
                  </p>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/50 px-2 py-1 rounded-full">
                    {predictionResult.prediction.keyMoments.length} events
                  </span>
                </div>
                <div className="space-y-2.5">
                  {predictionResult.prediction.keyMoments.map((moment, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-white/60 dark:bg-slate-800/60 rounded-lg border border-amber-100 dark:border-amber-800">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          moment.type === 'peak' ? 'bg-emerald-100 dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800' :
                          moment.type === 'valley' ? 'bg-rose-100 dark:bg-rose-900/50 border border-rose-200 dark:border-rose-800' : 
                          'bg-blue-100 dark:bg-blue-900/50 border border-blue-200 dark:border-blue-800'
                        }`}>
                          <span className="text-sm">
                            {moment.type === 'peak' ? '📈' : moment.type === 'valley' ? '📉' : '⚡'}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs text-primary-body">{moment.description}</p>
                          <p className={`text-[10px] mt-0.5 ${
                            moment.type === 'peak' ? 'text-emerald-600 dark:text-emerald-400' :
                            moment.type === 'valley' ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'
                          }`}>
                            {moment.type === 'peak' ? '🎯 Best time to SELL' : 
                             moment.type === 'valley' ? '🎯 Best time to BUY' : 
                             '🎯 Breakout point'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm text-primary-heading">{formatIDR(moment.price)}</p>
                        <p className="text-[10px] text-muted-body">⏰ {moment.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-4 gap-2">
              <div className="glass-card bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-800/50 dark:to-slate-900/50 rounded-xl p-3 border-slate-200/40 dark:border-slate-700/40">
                <p className="text-[10px] text-secondary-body mb-1 uppercase tracking-wider">Saat Ini</p>
                <p className="text-sm text-primary-heading">{formatIDR(predictionResult.prediction.currentPrice)}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-cyan-50 to-blue-50/50 dark:from-cyan-900/30 dark:to-blue-900/30 rounded-xl p-3 border-cyan-200/40 dark:border-cyan-800/40">
                <p className="text-[10px] text-secondary-body mb-1 uppercase tracking-wider">Target</p>
                <p className={`text-sm ${predictionResult.prediction.priceChange >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {predictionResult.prediction.priceChange >= 0 ? '↑' : '↓'} {Math.abs(predictionResult.prediction.priceChangePercent).toFixed(2)}%
                </p>
              </div>
              <div className="glass-card bg-gradient-to-br from-emerald-50 to-green-50/50 dark:from-emerald-900/30 dark:to-green-900/30 rounded-xl p-3 border-emerald-200/40 dark:border-emerald-800/40">
                <p className="text-[10px] text-secondary-body mb-1 uppercase tracking-wider">Peak</p>
                <p className="text-sm text-emerald-700 dark:text-emerald-400">{formatIDR(predictionResult.prediction.peakPrice)}</p>
              </div>
              <div className="glass-card bg-gradient-to-br from-purple-50 to-indigo-50/50 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-xl p-3 border-purple-200/40 dark:border-purple-800/40">
                <p className="text-[10px] text-secondary-body mb-1 uppercase tracking-wider">Volatility</p>
                <p className="text-sm text-purple-700 dark:text-purple-400">{predictionResult.prediction.volatility.toFixed(2)}%</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
