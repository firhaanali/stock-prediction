// Backend API Integration Service for StockVision

const BACKEND_URL = 'http://localhost:5001';

// Import external factors service
import { getExternalFactorsAnalysis, type ExternalFactorsAnalysis } from './externalFactorsService';

// Import prediction cache utilities
import { predictionCache, getStableRandom } from './predictionCacheService';

// Import request throttler to prevent rate limiting
import { throttledRequest, RequestPriority } from './requestThrottler';

// Import tick size utilities for realistic IDX price rounding
import { roundToTick, isValidTick } from './tickSizeUtils';

// Import sentiment analysis for news-based adjustments
import { getCachedSentimentAnalysis, getSentimentImpactFactor } from './newsScraperService';

// Import model performance tracking for adaptive confidence
import { getConfidenceMultiplier, getAdaptiveModelWeights } from './modelPerformanceService';

// Re-export RequestPriority for convenience
export { RequestPriority };

// Cache for external factors (updated every 5 minutes)
let cachedExternalFactors: ExternalFactorsAnalysis | null = null;
let lastFetchTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Initialize external factors cache
 * Call this on app startup or when needed
 */
export async function initializeExternalFactors(): Promise<void> {
  try {
    cachedExternalFactors = await getExternalFactorsAnalysis();
    lastFetchTime = Date.now();
  } catch (error) {
    console.warn('Failed to fetch external factors, using defaults');
  }
}

/**
 * Get cached external factors or fetch if expired
 */
function getCachedExternalFactors(): ExternalFactorsAnalysis | null {
  const now = Date.now();
  
  // Fetch new data if cache expired
  if (!cachedExternalFactors || (now - lastFetchTime) > CACHE_DURATION) {
    // Async update in background
    initializeExternalFactors().catch(console.error);
  }
  
  return cachedExternalFactors;
}

/**
 * Calculate external bias from all factors
 * ✅ FIXED: More conservative, returns value between -0.2 and +0.2 for realistic predictions
 */
function calculateExternalBias(factors: ExternalFactorsAnalysis): number {
  const { macro, global, sentiment, overallScore } = factors;
  
  let bias = 0;
  
  // ✅ Overall score influence (primary) - reduced impact
  bias += (overallScore - 50) / 250; // ✅ -0.2 to +0.2 (was -0.5 to +0.5)
  
  // ✅ Macro factors adjustment - more subtle
  if (macro.biRateTrend === 'down') bias += 0.02; // ✅ was 0.05
  if (macro.biRateTrend === 'up') bias -= 0.02;
  if (macro.gdpGrowth > 5.0) bias += 0.03; // ✅ was 0.08
  if (macro.usdIdrChange < -0.5) bias += 0.02; // Rupiah strengthening
  
  // ✅ Global markets adjustment - reduced
  if (global.sp500.trend === 'bullish') bias += 0.03; // ✅ was 0.08
  if (global.sp500.trend === 'bearish') bias -= 0.03;
  if (global.nasdaq.trend === 'bullish') bias += 0.02; // ✅ was 0.06
  
  // ✅ Market sentiment adjustment - more conservative
  if (sentiment.sentiment === 'very-bullish') bias += 0.04; // ✅ was 0.12
  if (sentiment.sentiment === 'bullish') bias += 0.02; // ✅ was 0.08
  if (sentiment.sentiment === 'bearish') bias -= 0.02;
  if (sentiment.sentiment === 'very-bearish') bias -= 0.04;
  
  if (sentiment.foreignFlow.trend === 'buying') bias += 0.03; // ✅ was 0.08
  if (sentiment.foreignFlow.trend === 'selling') bias -= 0.03;
  
  // ✅ Clamp to more conservative range
  return Math.max(-0.15, Math.min(0.15, bias)); // ✅ ±15% max (was ±50%)
}

export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  dayHigh?: number;
  dayLow?: number;
  open?: number;
  previousClose?: number;
  timestamp: string;
}

export interface HistoricalDataPoint {
  date: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicators {
  sma_20?: number;
  sma_50?: number;
  rsi?: number;
  macd?: number;
  macd_signal?: number;
  bb_upper?: number;
  bb_middle?: number;
  bb_lower?: number;
}

export interface StockHistory {
  symbol: string;
  data: HistoricalDataPoint[];
  indicators: TechnicalIndicators;
}

export interface PredictionPoint {
  date: string;
  price: number;
  confidence: number;
}

export interface StockPrediction {
  symbol: string;
  model: string;
  current_price: number;
  predictions: PredictionPoint[];
  predicted_change: number;
  predicted_change_percent: number;
  signal: 'BUY' | 'SELL' | 'HOLD';
  indicators: TechnicalIndicators;
  accuracy: number;
  timestamp: string;
}

export interface ModelPrediction {
  model: 'LSTM' | 'GRU' | 'Transformer';
  prediction: number;
  confidence: number;
  signal: 'BUY' | 'SELL' | 'HOLD';
  accuracy: number;
}

export interface EnsemblePrediction {
  symbol: string;
  current_price: number;
  ensemble_prediction: number;
  ensemble_signal: 'BUY' | 'SELL' | 'HOLD';
  ensemble_confidence: number;
  predicted_change: number;
  predicted_change_percent: number;
  model_predictions: ModelPrediction[];
  consensus: {
    buy: number;
    hold: number;
    sell: number;
  };
  predictions: PredictionPoint[];
  indicators: TechnicalIndicators;
  timestamp: string;
}

export interface ChartPattern {
  name: string;
  confidence: number;
  type: 'bullish' | 'bearish';
}

export interface ChartAnalysis {
  patterns: ChartPattern[];
  recommendation: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  analysis: {
    trend: string;
    support_level: number;
    resistance_level: number;
  };
  timestamp: string;
}

export interface TrendingStock {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}

export interface MarketOverview {
  ihsg: number;
  ihsgChange: number;
  volume: number;
  gainers: number;
  losers: number;
  timestamp: string;
}

/**
 * Check if backend is available
 */
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${BACKEND_URL}/health`);
    return response.ok;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
}

/**
 * Get stock quote from backend (with request throttling)
 * 
 * @param symbol - Stock symbol (e.g., 'BBCA.JK')
 * @param silent - If true, suppress error logging
 * @param priority - Request priority (higher = executed first)
 */
export async function getStockQuote(
  symbol: string, 
  silent: boolean = false,
  priority: number = RequestPriority.NORMAL
): Promise<StockQuote> {
  // ✅ Wrap in throttled request to prevent rate limiting
  return throttledRequest(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/stocks/quote/${symbol}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        // ✅ Completely silent - no console logging
        // Throttler handles retry automatically
        throw new Error(`HTTP ${response.status}: Failed to fetch quote for ${symbol}`);
      }
      
      const data = await response.json();
      
      // Validate response
      if (!data || !data.symbol) {
        throw new Error(`Invalid quote data for ${symbol}`);
      }
      
      return data;
    } catch (error) {
      // ✅ Completely silent - no console logging
      // Throttler handles retry with exponential backoff
      throw error;
    }
  }, priority);
}

/**
 * Get historical stock data
 */
export async function getStockHistory(
  symbol: string,
  period: string = '3mo',
  interval: string = '1d'
): Promise<StockHistory> {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/stocks/history/${symbol}?period=${period}&interval=${interval}`,
      { 
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      }
    );
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Failed to fetch history for ${symbol}`);
    }
    
    const data = await response.json();
    
    // Validate response has data
    if (!data || !data.data || data.data.length === 0) {
      throw new Error(`No historical data available for ${symbol}`);
    }
    
    return data;
  } catch (error) {
    console.error(`Error fetching history for ${symbol}:`, error);
    // Re-throw to be caught by fetchHistoricalData fallback
    throw error;
  }
}

/**
 * Predict stock price using ML models
 */
export async function predictStock(
  symbol: string,
  model: 'LSTM' | 'GRU' | 'XGBoost' = 'LSTM',
  days: number = 7
): Promise<StockPrediction> {
  const response = await fetch(`${BACKEND_URL}/api/stocks/predict/${symbol}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model, days }),
  });
  if (!response.ok) {
    throw new Error(`Failed to predict ${symbol}`);
  }
  return response.json();
}

/**
 * Predict stock using ensemble of multiple models
 * This combines LSTM, GRU, and Transformer for more robust predictions
 */
export async function predictStockEnsemble(
  symbol: string,
  days: number = 7
): Promise<EnsemblePrediction> {
  const response = await fetch(`${BACKEND_URL}/api/stocks/predict/ensemble/${symbol}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ days }),
  });
  if (!response.ok) {
    throw new Error(`Failed to predict ${symbol} with ensemble`);
  }
  return response.json();
}

/**
 * Generate mock ensemble prediction - synchronous version
 * Uses cached external factors or defaults
 * 
 * ✅ ACCURACY & STABILITY IMPROVEMENTS (v2.2 - Enhanced):
 * - ✅ IDX TICK SIZE COMPLIANCE: All prices rounded to valid ticks
 * - ✅ NEWS SENTIMENT INTEGRATION: Real-time news impact on predictions
 * - ✅ ADAPTIVE CONFIDENCE: Adjusts based on historical performance
 * - ✅ PERFORMANCE TRACKING: Model weights adapt to accuracy metrics
 * - Removed bullish bias - now centered predictions (neutral)
 * - Reduced daily volatility from 1.5% to 0.4% (realistic for IDX blue chips)
 * - Strong mean reversion (0.75) to prevent runaway predictions
 * - Conservative trend component (70% of predicted change)
 * - External factors have stronger influence (15-25%)
 * - Lower confidence scores (65-85%) for realistic expectations
 * - Higher signal thresholds (±3% instead of ±2%)
 * - Uses seeded random for consistent results per stock+date
 * - Caching to prevent frequent changes
 */
export async function generateMockEnsemblePrediction(
  symbol: string,
  currentPrice: number,
  targetDate?: string
): Promise<EnsemblePrediction> {
  // Use today's date if not provided
  const predictionDate = targetDate || new Date().toISOString().split('T')[0];
  
  // ✅ Ensure current price follows IDX tick rules
  const validCurrentPrice = roundToTick(currentPrice);
  
  // ✅ CHECK CACHE FIRST
  const cacheKey = `ensemble:${symbol}:${predictionDate}`;
  const cached = predictionCache.get<EnsemblePrediction>(symbol, predictionDate, 'ensemble');
  
  if (cached) {
    // Return cached prediction for consistency
    return cached;
  }
  
  // ✅ Get external factors, sentiment analysis, and performance metrics
  const cachedFactors = getCachedExternalFactors();
  const externalBias = cachedFactors ? calculateExternalBias(cachedFactors) : 0;
  
  // ✅ NEW: Get sentiment impact (async but with timeout for non-blocking)
  let sentimentImpact = 0;
  try {
    const sentimentAnalysis = await Promise.race([
      getCachedSentimentAnalysis(symbol),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 500))
    ]) as Awaited<ReturnType<typeof getCachedSentimentAnalysis>>;
    sentimentImpact = getSentimentImpactFactor(sentimentAnalysis);
  } catch {
    // Sentiment analysis failed or timed out, continue with 0 impact
    sentimentImpact = 0;
  }
  
  // ✅ NEW: Get adaptive model weights based on performance
  const modelWeights = getAdaptiveModelWeights(symbol);
  
  // ✅ Generate realistic predictions with SEEDED RANDOM for consistency
  // Same stock + date = same prediction throughout the cache period
  // ✅ FIXED: Removed bullish bias, using centered random (0.5) for neutral predictions
  
  // LSTM: Long-term trend follower, conservative, smooth predictions
  const lstmRandom = getStableRandom(symbol, predictionDate, 1);
  const lstmTrendBias = (lstmRandom - 0.5) * 0.04; // ✅ Centered, very conservative (±2% max)
  const lstmExternalInfluence = externalBias * 0.15; // ✅ Strong external factor influence
  const lstmSentimentInfluence = sentimentImpact * 0.3; // ✅ NEW: Sentiment impact (30% weight)
  const lstmPredictionRaw = validCurrentPrice * (1 + lstmTrendBias + lstmExternalInfluence + lstmSentimentInfluence);
  const lstmPrediction = roundToTick(lstmPredictionRaw); // ✅ Round to valid IDX tick
  
  // GRU: Medium-term patterns, balanced, moderate volatility
  const gruRandom = getStableRandom(symbol, predictionDate, 2);
  const gruMomentumBias = (gruRandom - 0.5) * 0.06; // ✅ Centered, moderate (±3% max)
  const gruExternalInfluence = externalBias * 0.20; // ✅ Higher external influence
  const gruSentimentInfluence = sentimentImpact * 0.4; // ✅ NEW: Stronger sentiment impact (40%)
  const gruPredictionRaw = validCurrentPrice * (1 + gruMomentumBias + gruExternalInfluence + gruSentimentInfluence);
  const gruPrediction = roundToTick(gruPredictionRaw); // ✅ Round to valid IDX tick
  
  // Transformer: Complex pattern recognition, most aggressive, higher variance
  const transformerRandom = getStableRandom(symbol, predictionDate, 3);
  const transformerComplexBias = (transformerRandom - 0.5) * 0.08; // ✅ Centered, balanced (±4% max)
  const transformerExternalInfluence = externalBias * 0.25; // ✅ Strongest external influence
  const transformerSentimentInfluence = sentimentImpact * 0.5; // ✅ NEW: Highest sentiment impact (50%)
  const transformerPredictionRaw = validCurrentPrice * (1 + transformerComplexBias + transformerExternalInfluence + transformerSentimentInfluence);
  const transformerPrediction = roundToTick(transformerPredictionRaw); // ✅ Round to valid IDX tick

  // ✅ Enhanced ensemble with ADAPTIVE weighting based on performance + market conditions
  const marketVolatility = Math.abs(externalBias);
  
  // ✅ NEW: Use performance-based weights (blend with baseline)
  const baselineLstm = 0.30 + (marketVolatility * 0.1); // More weight in volatile markets
  const baselineGru = 0.35;
  const baselineTransformer = 0.35 - (marketVolatility * 0.1); // Less weight in volatile markets
  
  // Blend adaptive weights (70%) with baseline (30%) for stability
  const lstmWeight = (modelWeights.lstm * 0.7) + (baselineLstm * 0.3);
  const gruWeight = (modelWeights.gru * 0.7) + (baselineGru * 0.3);
  const transformerWeight = (modelWeights.transformer * 0.7) + (baselineTransformer * 0.3);
  
  const weightedSum = 
    lstmPrediction * lstmWeight +
    gruPrediction * gruWeight +
    transformerPrediction * transformerWeight;
  
  // Normalize by total weight and round to valid tick
  const totalWeight = lstmWeight + gruWeight + transformerWeight;
  const ensemblePredictionRaw = weightedSum / totalWeight;
  const ensemblePrediction = roundToTick(ensemblePredictionRaw); // ✅ Round to valid IDX tick

  const predictedChange = ensemblePrediction - validCurrentPrice;
  const predictedChangePercent = (predictedChange / validCurrentPrice) * 100;

  // ✅ Determine signals for each model - more conservative thresholds
  const getSignal = (prediction: number): 'BUY' | 'SELL' | 'HOLD' => {
    const change = ((prediction - validCurrentPrice) / validCurrentPrice) * 100;
    // ✅ Higher threshold for signals (3% instead of 2%) for more conservative recommendations
    if (change > 3) return 'BUY';
    if (change < -3) return 'SELL';
    return 'HOLD';
  };

  const lstmSignal = getSignal(lstmPrediction);
  const gruSignal = getSignal(gruPrediction);
  const transformerSignal = getSignal(transformerPrediction);
  const ensembleSignal = getSignal(ensemblePrediction);

  // Calculate consensus
  const signals = [lstmSignal, gruSignal, transformerSignal];
  const consensus = {
    buy: signals.filter(s => s === 'BUY').length,
    hold: signals.filter(s => s === 'HOLD').length,
    sell: signals.filter(s => s === 'SELL').length,
  };

  // Generate prediction points for next 7 days with realistic market dynamics
  const predictions: PredictionPoint[] = [];
  let prevPrice = validCurrentPrice;
  
  for (let i = 1; i <= 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const progress = i / 7;
    
    // Base trend movement (overall direction) - reduced to be more conservative
    const trendComponent = predictedChange * progress * 0.7; // ✅ Only 70% of predicted change
    
    // ✅ FIXED: Much lower daily volatility for realistic IDX stocks
    const dailyVolatility = validCurrentPrice * 0.004; // ✅ 0.4% daily volatility (realistic for blue chips)
    const dayRandom = getStableRandom(symbol, predictionDate, 100 + i);
    const randomWalk = (dayRandom - 0.5) * 2 * dailyVolatility;
    
    // ✅ FIXED: Strong mean reversion (prices tend to stay near current level)
    const expectedPrice = validCurrentPrice + (predictedChange * (i - 1) / 7);
    const deviation = prevPrice - expectedPrice;
    const meanReversion = -deviation * 0.75; // ✅ Strong pull back to trend (was 0.25)
    
    // ✅ FIXED: Reduced momentum to prevent runaway predictions
    const momentum = i > 1 ? (prevPrice - validCurrentPrice) * 0.05 : 0; // ✅ Weak momentum (was 0.15)
    
    // ✅ External factors with stronger influence
    const externalInfluence = externalBias * validCurrentPrice * 0.05 * (i / 7);
    
    // ✅ Combine all components for realistic, conservative price movement
    const predictionRaw = validCurrentPrice + trendComponent + randomWalk + meanReversion + momentum + externalInfluence;
    
    // ✅ CRITICAL: Round to valid IDX tick size (e.g., BCA tick=25: 7225, 7250, 7275)
    const prediction = roundToTick(predictionRaw);
    
    // Update prev price for next iteration
    prevPrice = prediction;
    
    predictions.push({
      date: date.toISOString().split('T')[0],
      price: prediction,
      confidence: 0.82 - (i * 0.05), // ✅ Lower starting confidence (82% -> decreasing to 47%)
    });
  }

  // ✅ Adjust confidence based on external factors AND performance history
  const baseConfidence = 0.78; // ✅ Lower base (was 0.87) for realistic expectations
  const confidenceBoost = cachedFactors && cachedFactors.overallScore > 60 ? 0.04 : 
                          cachedFactors && cachedFactors.overallScore < 40 ? -0.04 : 0;
  
  // ✅ NEW: Apply performance-based confidence multiplier (0.8-1.2x)
  const performanceMultiplier = getConfidenceMultiplier(symbol);
  const preliminaryConfidence = baseConfidence + confidenceBoost;
  const performanceAdjustedConfidence = preliminaryConfidence * performanceMultiplier;
  
  const adjustedConfidence = Math.min(0.85, Math.max(0.65, performanceAdjustedConfidence)); // ✅ Max 85% (was 95%)
  
  const result: EnsemblePrediction = {
    symbol,
    current_price: validCurrentPrice, // ✅ Use tick-validated price
    ensemble_prediction: ensemblePrediction,
    ensemble_signal: ensembleSignal,
    ensemble_confidence: adjustedConfidence,
    predicted_change: predictedChange,
    predicted_change_percent: predictedChangePercent,
    model_predictions: [
      {
        model: 'LSTM',
        prediction: lstmPrediction,
        confidence: 0.76, // ✅ More realistic confidence (was 0.85)
        signal: lstmSignal,
        accuracy: 0.74, // ✅ More realistic accuracy (was 0.82)
      },
      {
        model: 'GRU',
        prediction: gruPrediction,
        confidence: 0.79, // ✅ More realistic (was 0.88)
        signal: gruSignal,
        accuracy: 0.76, // ✅ More realistic (was 0.84)
      },
      {
        model: 'Transformer',
        prediction: transformerPrediction,
        confidence: 0.81, // ✅ More realistic (was 0.89)
        signal: transformerSignal,
        accuracy: 0.78, // ✅ More realistic (was 0.86)
      },
    ],
    consensus,
    predictions,
    indicators: {
      sma_20: validCurrentPrice * 0.98,
      sma_50: validCurrentPrice * 0.95,
      rsi: 45 + Math.random() * 20,
      macd: (Math.random() - 0.5) * 100,
      macd_signal: (Math.random() - 0.5) * 80,
    },
    timestamp: new Date().toISOString(),
  };
  
  // ✅ Cache the result for 5 minutes
  predictionCache.set(symbol, predictionDate, 'ensemble', result);
  
  return result;
}

/**
 * Analyze chart image with AI
 */
export async function analyzeChart(imageData: string): Promise<ChartAnalysis> {
  const response = await fetch(`${BACKEND_URL}/api/chart/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ image: imageData }),
  });
  if (!response.ok) {
    throw new Error('Failed to analyze chart');
  }
  return response.json();
}

/**
 * Get trending stocks
 */
export async function getTrendingStocks(): Promise<TrendingStock[]> {
  const response = await fetch(`${BACKEND_URL}/api/stocks/trending`);
  if (!response.ok) {
    throw new Error('Failed to fetch trending stocks');
  }
  const data = await response.json();
  return data.stocks;
}

/**
 * Get list of available stocks
 */
export async function getStockList(): Promise<any[]> {
  const response = await fetch(`${BACKEND_URL}/api/stocks/list`);
  if (!response.ok) {
    throw new Error('Failed to fetch stock list');
  }
  const data = await response.json();
  return data.stocks;
}

/**
 * Get market overview (IHSG and market statistics) with throttling
 */
export async function getMarketOverview(silent: boolean = false): Promise<MarketOverview> {
  // ✅ High priority for market overview (visible on dashboard)
  return throttledRequest(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/market/overview`);
      if (!response.ok) {
        // ✅ Completely silent - no console logging
        throw new Error('Failed to fetch market overview');
      }
      return response.json();
    } catch (error) {
      // ✅ Completely silent - throttler handles retry
      throw error;
    }
  }, RequestPriority.HIGH); // High priority
}
