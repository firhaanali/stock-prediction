/**
 * Backtesting Service
 * 
 * Validates prediction accuracy using historical data
 * Calculates real accuracy metrics for model performance
 * 
 * Features:
 * - Historical prediction validation
 * - Accuracy metrics (MAE, RMSE, directional accuracy)
 * - Performance tracking over time
 * - Model confidence calibration
 */

import { predictionCache } from './predictionCacheService';

export interface BacktestResult {
  symbol: string;
  date: string;
  predictedPrice: number;
  actualPrice: number;
  error: number;
  errorPercent: number;
  direction: 'correct' | 'incorrect'; // Did we predict up/down correctly?
  predictedChange: number;
  actualChange: number;
}

export interface BacktestMetrics {
  symbol: string;
  totalPredictions: number;
  averageError: number; // MAE (Mean Absolute Error)
  averageErrorPercent: number; // MAPE (Mean Absolute Percentage Error)
  rmse: number; // Root Mean Square Error
  directionalAccuracy: number; // % of correct up/down predictions
  signalAccuracy: {
    buy: number; // % of successful BUY signals
    sell: number; // % of successful SELL signals
    hold: number; // % of successful HOLD signals
  };
  overallScore: number; // 0-100 composite score
  lastUpdated: string;
  sampleSize: number;
}

export interface BacktestStorage {
  results: BacktestResult[];
  metrics: Record<string, BacktestMetrics>; // symbol -> metrics
  lastCalculated: string;
}

const STORAGE_KEY = 'stockvision_backtest_data';
const MAX_RESULTS_PER_STOCK = 100; // Keep last 100 backtests per stock

/**
 * Load backtest data from localStorage
 */
function loadBacktestData(): BacktestStorage {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.warn('Failed to load backtest data:', error);
  }
  
  return {
    results: [],
    metrics: {},
    lastCalculated: new Date().toISOString(),
  };
}

/**
 * Save backtest data to localStorage
 */
function saveBacktestData(data: BacktestStorage): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('Failed to save backtest data:', error);
  }
}

/**
 * Record a prediction vs actual result for backtesting
 * 
 * @param symbol Stock symbol
 * @param predictionDate When prediction was made
 * @param predictedPrice What price was predicted
 * @param predictedChange Predicted change %
 * @param actualPrice Actual price on target date
 * @param basePrice Base price when prediction was made
 */
export function recordBacktestResult(
  symbol: string,
  predictionDate: string,
  predictedPrice: number,
  predictedChange: number,
  actualPrice: number,
  basePrice: number
): void {
  const data = loadBacktestData();
  
  const actualChange = ((actualPrice - basePrice) / basePrice) * 100;
  const error = Math.abs(predictedPrice - actualPrice);
  const errorPercent = (error / actualPrice) * 100;
  
  // Determine if direction was correct
  const predictedDirection = predictedChange > 0 ? 'up' : predictedChange < 0 ? 'down' : 'flat';
  const actualDirection = actualChange > 0 ? 'up' : actualChange < 0 ? 'down' : 'flat';
  const directionCorrect = predictedDirection === actualDirection || 
                           (predictedDirection === 'flat' && Math.abs(actualChange) < 1);
  
  const result: BacktestResult = {
    symbol,
    date: predictionDate,
    predictedPrice,
    actualPrice,
    error,
    errorPercent,
    direction: directionCorrect ? 'correct' : 'incorrect',
    predictedChange,
    actualChange,
  };
  
  // Add result
  data.results.push(result);
  
  // Trim old results per stock
  const stockResults = data.results.filter(r => r.symbol === symbol);
  if (stockResults.length > MAX_RESULTS_PER_STOCK) {
    const toRemove = stockResults.slice(0, stockResults.length - MAX_RESULTS_PER_STOCK);
    data.results = data.results.filter(r => !toRemove.includes(r));
  }
  
  // Recalculate metrics for this stock
  calculateMetricsForStock(symbol, data);
  
  data.lastCalculated = new Date().toISOString();
  saveBacktestData(data);
}

/**
 * Calculate accuracy metrics for a specific stock
 */
function calculateMetricsForStock(symbol: string, data: BacktestStorage): void {
  const results = data.results.filter(r => r.symbol === symbol);
  
  if (results.length === 0) {
    return;
  }
  
  // Calculate MAE (Mean Absolute Error)
  const totalError = results.reduce((sum, r) => sum + r.error, 0);
  const averageError = totalError / results.length;
  
  // Calculate MAPE (Mean Absolute Percentage Error)
  const totalErrorPercent = results.reduce((sum, r) => sum + r.errorPercent, 0);
  const averageErrorPercent = totalErrorPercent / results.length;
  
  // Calculate RMSE (Root Mean Square Error)
  const sumSquaredErrors = results.reduce((sum, r) => sum + (r.error * r.error), 0);
  const rmse = Math.sqrt(sumSquaredErrors / results.length);
  
  // Calculate directional accuracy
  const correctDirections = results.filter(r => r.direction === 'correct').length;
  const directionalAccuracy = (correctDirections / results.length) * 100;
  
  // Calculate signal accuracy (BUY/SELL/HOLD)
  const buySignals = results.filter(r => r.predictedChange > 3);
  const sellSignals = results.filter(r => r.predictedChange < -3);
  const holdSignals = results.filter(r => Math.abs(r.predictedChange) <= 3);
  
  const successfulBuys = buySignals.filter(r => r.actualChange > 0).length;
  const successfulSells = sellSignals.filter(r => r.actualChange < 0).length;
  const successfulHolds = holdSignals.filter(r => Math.abs(r.actualChange) < 2).length;
  
  const buyAccuracy = buySignals.length > 0 ? (successfulBuys / buySignals.length) * 100 : 0;
  const sellAccuracy = sellSignals.length > 0 ? (successfulSells / sellSignals.length) * 100 : 0;
  const holdAccuracy = holdSignals.length > 0 ? (successfulHolds / holdSignals.length) * 100 : 0;
  
  // Calculate overall score (0-100)
  // Weighted: 40% directional accuracy, 30% MAPE, 30% signal accuracy
  const mapeScore = Math.max(0, 100 - (averageErrorPercent * 10)); // Lower MAPE = higher score
  const avgSignalAccuracy = (buyAccuracy + sellAccuracy + holdAccuracy) / 3;
  const overallScore = (
    (directionalAccuracy * 0.4) +
    (mapeScore * 0.3) +
    (avgSignalAccuracy * 0.3)
  );
  
  const metrics: BacktestMetrics = {
    symbol,
    totalPredictions: results.length,
    averageError,
    averageErrorPercent,
    rmse,
    directionalAccuracy,
    signalAccuracy: {
      buy: buyAccuracy,
      sell: sellAccuracy,
      hold: holdAccuracy,
    },
    overallScore,
    lastUpdated: new Date().toISOString(),
    sampleSize: results.length,
  };
  
  data.metrics[symbol] = metrics;
}

/**
 * Get backtest metrics for a specific stock
 */
export function getBacktestMetrics(symbol: string): BacktestMetrics | null {
  const data = loadBacktestData();
  return data.metrics[symbol] || null;
}

/**
 * Get all backtest metrics
 */
export function getAllBacktestMetrics(): Record<string, BacktestMetrics> {
  const data = loadBacktestData();
  return data.metrics;
}

/**
 * Get backtest results for a specific stock
 */
export function getBacktestResults(symbol: string): BacktestResult[] {
  const data = loadBacktestData();
  return data.results.filter(r => r.symbol === symbol);
}

/**
 * Clear backtest data for a stock or all stocks
 */
export function clearBacktestData(symbol?: string): void {
  if (!symbol) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  
  const data = loadBacktestData();
  data.results = data.results.filter(r => r.symbol !== symbol);
  delete data.metrics[symbol];
  saveBacktestData(data);
}

/**
 * Get adjusted confidence based on backtest performance
 * 
 * @param symbol Stock symbol
 * @param baseConfidence Original model confidence (0-1)
 * @returns Adjusted confidence (0-1)
 */
export function getAdjustedConfidence(
  symbol: string,
  baseConfidence: number
): number {
  const metrics = getBacktestMetrics(symbol);
  
  if (!metrics || metrics.sampleSize < 10) {
    // Not enough data, return base confidence slightly reduced
    return baseConfidence * 0.95;
  }
  
  // Adjust based on overall score
  const performanceMultiplier = metrics.overallScore / 100;
  const adjusted = baseConfidence * (0.7 + (performanceMultiplier * 0.3));
  
  // Clamp between 0.5 and 0.95
  return Math.max(0.5, Math.min(0.95, adjusted));
}

/**
 * Simulate backtesting with historical data
 * This would ideally fetch real historical predictions vs actual prices
 * For now, we'll use a simplified approach
 */
export async function runBacktest(
  symbol: string,
  daysBack: number = 30
): Promise<BacktestMetrics | null> {
  try {
    // In a real implementation, this would:
    // 1. Fetch historical price data
    // 2. Generate predictions for each historical date
    // 3. Compare predictions with actual outcomes
    // 4. Calculate metrics
    
    // For now, we'll just return existing metrics if available
    const metrics = getBacktestMetrics(symbol);
    return metrics;
  } catch (error) {
    console.error('Backtest failed:', error);
    return null;
  }
}

/**
 * Get performance summary for dashboard
 */
export function getPerformanceSummary(): {
  totalStocks: number;
  averageAccuracy: number;
  bestPerformers: { symbol: string; score: number }[];
  worstPerformers: { symbol: string; score: number }[];
  totalPredictions: number;
} {
  const allMetrics = getAllBacktestMetrics();
  const metricsArray = Object.values(allMetrics);
  
  if (metricsArray.length === 0) {
    return {
      totalStocks: 0,
      averageAccuracy: 0,
      bestPerformers: [],
      worstPerformers: [],
      totalPredictions: 0,
    };
  }
  
  const totalPredictions = metricsArray.reduce((sum, m) => sum + m.totalPredictions, 0);
  const averageAccuracy = metricsArray.reduce((sum, m) => sum + m.overallScore, 0) / metricsArray.length;
  
  const sorted = [...metricsArray].sort((a, b) => b.overallScore - a.overallScore);
  const bestPerformers = sorted.slice(0, 5).map(m => ({
    symbol: m.symbol,
    score: m.overallScore,
  }));
  const worstPerformers = sorted.slice(-5).reverse().map(m => ({
    symbol: m.symbol,
    score: m.overallScore,
  }));
  
  return {
    totalStocks: metricsArray.length,
    averageAccuracy,
    bestPerformers,
    worstPerformers,
    totalPredictions,
  };
}
