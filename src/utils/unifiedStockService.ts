/**
 * Unified Stock Service
 * Single entry point for all stock data - handles multiple API sources intelligently
 * 
 * This service can work with:
 * 1. ONE comprehensive API (if you have all endpoints)
 * 2. Multiple APIs (fallback and specialized data)
 * 3. Automatic failover between sources
 */

// Import existing services
import { 
  getStockQuote as getYahooQuote,
  getStockHistory as getYahooHistory,
  predictStockEnsemble,
  analyzeChart,
  getTrendingStocks as getYahooTrending,
  getMarketOverview as getYahooMarket,
  type StockQuote,
  type StockHistory,
  type EnsemblePrediction,
  type ChartAnalysis,
  type TrendingStock,
  type MarketOverview
} from './backendService';

import {
  fetchIndonesianStockQuote,
  fetchIndonesianStockHistory,
  fetchIndonesianStockNews,
  isApiConfigured as isIndonesianApiConfigured,
  type IndonesianStockQuote
} from './indonesianStockApiService';

import { generateMockNewsSentiment, generateMockInsiderData } from './insightSentryService';
import { getStockInfo, type StockInfo } from './stockService';

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Set this to your API preference:
 * - 'indonesian': Use Indonesian API as primary source (REQUIRES API KEY)
 * - 'yahoo': Use Yahoo Finance as primary source (RECOMMENDED - FREE & RELIABLE)
 * - 'hybrid': Try Indonesian first, fallback to Yahoo
 * 
 * RECOMMENDATION: Keep 'yahoo' for production use
 * Yahoo Finance provides excellent coverage of Indonesian stocks with 15-20 min delay
 * which is acceptable for portfolio tracking, analysis, and ML predictions.
 */
const PRIMARY_API: 'indonesian' | 'yahoo' | 'hybrid' = 'yahoo';

/**
 * Enable/disable specific features based on API capabilities
 * 
 * All features work perfectly with Yahoo Finance (15-20 min delayed data)
 * Delay is acceptable for analysis, predictions, and portfolio tracking
 */
const FEATURES = {
  realTimeQuotes: true,      // Stock quotes (Yahoo: 15-20 min delay - acceptable!)
  historicalData: true,       // Historical OHLCV data (Yahoo: excellent coverage)
  technicalIndicators: true,  // RSI, MACD, SMA, Bollinger (calculated from historical)
  mlPredictions: true,        // LSTM/GRU/Transformer predictions (trained on historical)
  chartAnalysis: true,        // Chart pattern recognition (works with delayed data)
  news: true,                 // News and sentiment (using mock data currently)
  insider: true,              // Insider trading activity (using mock data - not available for Indonesian stocks)
  marketOverview: true,       // IHSG and market stats (Yahoo provides this)
};

// ============================================================================
// UNIFIED INTERFACES
// ============================================================================

export interface UnifiedStockQuote extends StockQuote {
  source: 'indonesian-api' | 'yahoo-finance' | 'cache';
}

export interface UnifiedStockHistory extends StockHistory {
  source: 'indonesian-api' | 'yahoo-finance' | 'cache';
}

export interface UnifiedNews {
  title: string;
  source: string;
  url: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  score: number;
  publishedAt: string;
  summary?: string;
}

export interface UnifiedInsiderTransaction {
  name: string;
  position: string;
  transactionType: 'buy' | 'sell';
  shares: number;
  price: number;
  value: number;
  date: string;
}

// ============================================================================
// MAIN SERVICE FUNCTIONS
// ============================================================================

/**
 * Fetch stock quote - automatically selects best API source
 * @param symbol - Stock symbol (e.g., 'BBCA', 'BBRI')
 */
export async function fetchStockQuote(symbol: string): Promise<UnifiedStockQuote> {
  try {
    // Try Indonesian API first if configured and primary
    if ((PRIMARY_API === 'indonesian' || PRIMARY_API === 'hybrid') && isIndonesianApiConfigured()) {
      try {
        const quote = await fetchIndonesianStockQuote(symbol);
        return {
          symbol: quote.symbol,
          price: quote.price,
          change: quote.change,
          changePercent: quote.changePercent,
          volume: quote.volume,
          marketCap: 0,
          dayHigh: quote.high,
          dayLow: quote.low,
          open: quote.open,
          previousClose: quote.previousClose,
          timestamp: quote.timestamp,
          source: 'indonesian-api',
        };
      } catch (error) {
        console.warn('Indonesian API failed, falling back to Yahoo:', error);
        if (PRIMARY_API === 'indonesian') throw error; // Don't fallback if explicitly set to indonesian
      }
    }

    // Fallback to Yahoo Finance
    const quote = await getYahooQuote(symbol);
    return {
      ...quote,
      source: 'yahoo-finance',
    };
  } catch (error) {
    console.error(`Failed to fetch quote for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Fetch historical stock data
 * @param symbol - Stock symbol
 * @param period - Time period (1d, 5d, 1mo, 3mo, 6mo, 1y)
 * @param interval - Data interval (1m, 5m, 15m, 1h, 1d)
 */
export async function fetchStockHistory(
  symbol: string,
  period: string = '3mo',
  interval: string = '1d'
): Promise<UnifiedStockHistory> {
  try {
    // Try Indonesian API first if configured
    if ((PRIMARY_API === 'indonesian' || PRIMARY_API === 'hybrid') && isIndonesianApiConfigured()) {
      try {
        const history = await fetchIndonesianStockHistory(symbol, period);
        return {
          symbol: history.symbol,
          data: history.data.map(d => ({
            date: d.date,
            timestamp: new Date(d.date).getTime(),
            open: d.open,
            high: d.high,
            low: d.low,
            close: d.close,
            volume: d.volume,
          })),
          indicators: {}, // Will be calculated by backend if needed
          source: 'indonesian-api',
        };
      } catch (error) {
        console.warn('Indonesian API failed for history, falling back to Yahoo:', error);
      }
    }

    // Fallback to Yahoo Finance
    const history = await getYahooHistory(symbol, period, interval);
    return {
      ...history,
      source: 'yahoo-finance',
    };
  } catch (error) {
    console.error(`Failed to fetch history for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Get stock predictions using ensemble ML models
 * @param symbol - Stock symbol
 * @param days - Number of days to predict
 */
export async function fetchStockPrediction(
  symbol: string,
  days: number = 7
): Promise<EnsemblePrediction> {
  if (!FEATURES.mlPredictions) {
    throw new Error('ML predictions feature is disabled');
  }

  try {
    // ML predictions always come from Python backend (specialized)
    return await predictStockEnsemble(symbol, days);
  } catch (error) {
    console.error(`Failed to fetch prediction for ${symbol}:`, error);
    throw error;
  }
}

/**
 * Analyze chart image for patterns
 * @param imageFile - Chart image file
 */
export async function fetchChartAnalysis(imageFile: File): Promise<ChartAnalysis> {
  if (!FEATURES.chartAnalysis) {
    throw new Error('Chart analysis feature is disabled');
  }

  try {
    // Chart analysis always from Python backend (specialized CV model)
    return await analyzeChart(imageFile);
  } catch (error) {
    console.error('Failed to analyze chart:', error);
    throw error;
  }
}

/**
 * Get trending/popular stocks
 * @param limit - Number of stocks to return
 */
export async function fetchTrendingStocks(limit: number = 10): Promise<TrendingStock[]> {
  try {
    // Currently from Yahoo Finance backend
    // TODO: Add Indonesian API support when available
    return await getYahooTrending(limit);
  } catch (error) {
    console.error('Failed to fetch trending stocks:', error);
    throw error;
  }
}

/**
 * Get market overview (IHSG, volume, gainers/losers)
 */
export async function fetchMarketOverview(): Promise<MarketOverview> {
  if (!FEATURES.marketOverview) {
    throw new Error('Market overview feature is disabled');
  }

  try {
    // Currently from Yahoo Finance backend
    // TODO: Add Indonesian API support when available
    return await getYahooMarket();
  } catch (error) {
    console.error('Failed to fetch market overview:', error);
    throw error;
  }
}

/**
 * Get news articles for a stock
 * @param symbol - Stock symbol
 */
export async function fetchStockNews(symbol: string): Promise<UnifiedNews[]> {
  if (!FEATURES.news) {
    return [];
  }

  try {
    // Try Indonesian API first if configured
    if (isIndonesianApiConfigured()) {
      try {
        const news = await fetchIndonesianStockNews(symbol);
        return news.map(n => ({
          title: n.title,
          source: n.source,
          url: n.url,
          sentiment: n.sentiment,
          score: 0,
          publishedAt: n.publishedAt,
          summary: n.content,
        }));
      } catch (error) {
        console.warn('Indonesian API failed for news, using mock:', error);
      }
    }

    // Fallback to mock data (better than nothing)
    const stockInfo = getStockInfo(symbol);
    const mockData = generateMockNewsSentiment(stockInfo?.name || symbol);
    return mockData.articles;
  } catch (error) {
    console.error(`Failed to fetch news for ${symbol}:`, error);
    return [];
  }
}

/**
 * Get insider trading activity
 * @param symbol - Stock symbol
 */
export async function fetchInsiderActivity(symbol: string): Promise<UnifiedInsiderTransaction[]> {
  if (!FEATURES.insider) {
    return [];
  }

  try {
    // Currently using mock data - Indonesian stocks rarely have public insider data
    const stockInfo = getStockInfo(symbol);
    const mockData = generateMockInsiderData(stockInfo?.name || symbol);
    return mockData.transactions;
  } catch (error) {
    console.error(`Failed to fetch insider activity for ${symbol}:`, error);
    return [];
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if the unified service is properly configured
 */
export function isServiceConfigured(): {
  configured: boolean;
  primaryApi: string;
  features: typeof FEATURES;
  warnings: string[];
} {
  const warnings: string[] = [];

  if (!isIndonesianApiConfigured() && PRIMARY_API === 'indonesian') {
    warnings.push('Indonesian API selected but not configured. Will fallback to Yahoo Finance.');
  }

  if (!FEATURES.mlPredictions) {
    warnings.push('ML predictions are disabled. Check Python backend connection.');
  }

  return {
    configured: true,
    primaryApi: PRIMARY_API,
    features: FEATURES,
    warnings,
  };
}

/**
 * Get API source information for debugging
 */
export function getApiSourceInfo() {
  return {
    primary: PRIMARY_API,
    indonesianApiConfigured: isIndonesianApiConfigured(),
    features: FEATURES,
    endpoints: {
      quotes: PRIMARY_API === 'yahoo' ? 'Yahoo Finance' : 'Indonesian API → Yahoo',
      history: PRIMARY_API === 'yahoo' ? 'Yahoo Finance' : 'Indonesian API → Yahoo',
      predictions: 'Python Backend (LSTM/GRU/Transformer)',
      chartAnalysis: 'Python Backend (Computer Vision)',
      news: isIndonesianApiConfigured() ? 'Indonesian API' : 'Mock Data',
      insider: 'Mock Data (Indonesian stocks have limited insider data)',
      trending: 'Yahoo Finance',
      market: 'Yahoo Finance',
    },
  };
}

// ============================================================================
// EXPORT ALL
// ============================================================================

export {
  // Types from other services
  type StockQuote,
  type StockHistory,
  type EnsemblePrediction,
  type ChartAnalysis,
  type TrendingStock,
  type MarketOverview,
  type StockInfo,
};

// Make this the primary export
export default {
  fetchStockQuote,
  fetchStockHistory,
  fetchStockPrediction,
  fetchChartAnalysis,
  fetchTrendingStocks,
  fetchMarketOverview,
  fetchStockNews,
  fetchInsiderActivity,
  isServiceConfigured,
  getApiSourceInfo,
};
