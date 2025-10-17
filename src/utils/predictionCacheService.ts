/**
 * Prediction Cache Service
 * 
 * Menyediakan caching untuk prediksi saham agar hasil konsisten dan tidak berubah-ubah.
 * Solusi untuk masalah:
 * - Prediksi yang terlalu sering berubah
 * - Perbedaan hasil yang terlalu jauh antar refresh
 * - User experience yang membingungkan
 * 
 * Strategy:
 * 1. Cache prediksi per stock+date+granularity
 * 2. TTL (Time To Live) berbeda tergantung market status
 * 3. Smooth transition antar prediksi
 * 4. Seeded random untuk konsistensi
 */

import { createIntradayRandomGenerator } from './seededRandom';

interface CachedPrediction<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
  stockCode: string;
  targetDate: string;
  granularity?: string;
}

class PredictionCacheService {
  private cache: Map<string, CachedPrediction<any>>;
  
  // Cache TTL (Time To Live) in milliseconds
  private readonly CACHE_TTL = {
    MARKET_OPEN: 5 * 60 * 1000,    // 5 minutes during market hours (untuk real-time feel)
    MARKET_CLOSED: 15 * 60 * 1000,  // 15 minutes after market close (data lebih stabil)
    FUTURE_DATE: 30 * 60 * 1000,    // 30 minutes untuk prediksi tanggal masa depan (paling stabil)
  };
  
  constructor() {
    this.cache = new Map();
    
    // Cleanup expired cache every 5 minutes
    setInterval(() => this.cleanupExpired(), 5 * 60 * 1000);
  }
  
  /**
   * Generate cache key
   */
  private getCacheKey(
    stockCode: string,
    targetDate: string,
    granularity?: string
  ): string {
    const gran = granularity || 'default';
    return `${stockCode}:${targetDate}:${gran}`;
  }
  
  /**
   * Check if market is currently open
   */
  private isMarketOpen(): boolean {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday, 6 = Saturday
    const hour = now.getHours();
    const minute = now.getMinutes();
    const currentMinutes = hour * 60 + minute;
    
    // Weekend
    if (day === 0 || day === 6) return false;
    
    // Weekday market hours: 09:00 - 15:50
    const marketOpen = 9 * 60; // 540
    const marketClose = 15 * 60 + 50; // 950
    
    return currentMinutes >= marketOpen && currentMinutes <= marketClose;
  }
  
  /**
   * Determine appropriate TTL based on conditions
   */
  private getTTL(targetDate: string): number {
    const today = new Date().toISOString().split('T')[0];
    const isFutureDate = targetDate > today;
    
    if (isFutureDate) {
      // Prediksi untuk tanggal masa depan = paling stabil
      return this.CACHE_TTL.FUTURE_DATE;
    }
    
    if (this.isMarketOpen()) {
      // Market buka = refresh lebih sering (tapi tidak terlalu sering!)
      return this.CACHE_TTL.MARKET_OPEN;
    }
    
    // Market tutup atau past date = stabil
    return this.CACHE_TTL.MARKET_CLOSED;
  }
  
  /**
   * Get cached prediction
   */
  get<T>(
    stockCode: string,
    targetDate: string,
    granularity?: string
  ): T | null {
    const key = this.getCacheKey(stockCode, targetDate, granularity);
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }
    
    const now = Date.now();
    
    // Check if expired
    if (now > cached.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data as T;
  }
  
  /**
   * Set prediction in cache
   */
  set<T>(
    stockCode: string,
    targetDate: string,
    data: T,
    granularity?: string
  ): void {
    const key = this.getCacheKey(stockCode, targetDate, granularity);
    const now = Date.now();
    const ttl = this.getTTL(targetDate);
    
    const cached: CachedPrediction<T> = {
      data,
      timestamp: now,
      expiresAt: now + ttl,
      stockCode,
      targetDate,
      granularity,
    };
    
    this.cache.set(key, cached);
  }
  
  /**
   * Check if prediction exists in cache (without retrieving)
   */
  has(
    stockCode: string,
    targetDate: string,
    granularity?: string
  ): boolean {
    const key = this.getCacheKey(stockCode, targetDate, granularity);
    const cached = this.cache.get(key);
    
    if (!cached) return false;
    
    const now = Date.now();
    return now <= cached.expiresAt;
  }
  
  /**
   * Invalidate specific cache entry
   */
  invalidate(
    stockCode: string,
    targetDate: string,
    granularity?: string
  ): void {
    const key = this.getCacheKey(stockCode, targetDate, granularity);
    this.cache.delete(key);
  }
  
  /**
   * Invalidate all cache for a stock
   */
  invalidateStock(stockCode: string): void {
    const keysToDelete: string[] = [];
    
    for (const [key, cached] of this.cache.entries()) {
      if (cached.stockCode === stockCode) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
  }
  
  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
  }
  
  /**
   * Remove expired entries
   */
  private cleanupExpired(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    for (const [key, cached] of this.cache.entries()) {
      if (now > cached.expiresAt) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
    
    if (keysToDelete.length > 0) {
      console.log(`🧹 Cleaned up ${keysToDelete.length} expired prediction cache entries`);
    }
  }
  
  /**
   * Get cache statistics
   */
  getStats() {
    const now = Date.now();
    let valid = 0;
    let expired = 0;
    
    for (const cached of this.cache.values()) {
      if (now <= cached.expiresAt) {
        valid++;
      } else {
        expired++;
      }
    }
    
    return {
      total: this.cache.size,
      valid,
      expired,
      hitRate: 0, // TODO: Track hits/misses
    };
  }
  
  /**
   * Get cache info for debugging
   */
  getCacheInfo(): Array<{
    key: string;
    stockCode: string;
    targetDate: string;
    age: number;
    ttl: number;
    expired: boolean;
  }> {
    const now = Date.now();
    const info: Array<any> = [];
    
    for (const [key, cached] of this.cache.entries()) {
      info.push({
        key,
        stockCode: cached.stockCode,
        targetDate: cached.targetDate,
        age: Math.round((now - cached.timestamp) / 1000), // seconds
        ttl: Math.round((cached.expiresAt - cached.timestamp) / 1000), // seconds
        expired: now > cached.expiresAt,
      });
    }
    
    return info;
  }
}

// Singleton instance
export const predictionCache = new PredictionCacheService();

/**
 * Generate stable seeded random value for predictions
 * Same stock + date + index = same random value
 */
export function getStableRandom(
  stockCode: string,
  targetDate: string,
  index: number = 0
): number {
  // Parse targetDate string to Date object (format: YYYY-MM-DD)
  const date = new Date(targetDate);
  
  // Create RNG with stock code and date, append index to ensure uniqueness
  const seedWithIndex = `${stockCode}-${index}`;
  const rng = createIntradayRandomGenerator(seedWithIndex, date);
  
  // Call .next() method to get random value
  return rng.next();
}

/**
 * Generate stable random range
 */
export function getStableRandomRange(
  stockCode: string,
  targetDate: string,
  index: number,
  min: number,
  max: number
): number {
  const random = getStableRandom(stockCode, targetDate, index);
  return min + random * (max - min);
}

/**
 * Apply smoothing to prediction changes
 * Prevents sudden jumps between cache refreshes
 */
export function smoothPredictionChange(
  oldValue: number,
  newValue: number,
  smoothingFactor: number = 0.3
): number {
  // Weighted average: old value has more weight to smooth transition
  return oldValue * (1 - smoothingFactor) + newValue * smoothingFactor;
}

/**
 * Check if prediction change is too large (potential anomaly)
 */
export function isAnomalousChange(
  oldValue: number,
  newValue: number,
  maxChangePercent: number = 5
): boolean {
  const change = Math.abs((newValue - oldValue) / oldValue) * 100;
  return change > maxChangePercent;
}

/**
 * Get cache status for UI display
 */
export function getCacheStatus(
  stockCode: string,
  targetDate: string,
  granularity?: string
): {
  cached: boolean;
  age?: number; // seconds
  ttl?: number; // seconds
} {
  const key = predictionCache['getCacheKey'](stockCode, targetDate, granularity);
  const cached = predictionCache['cache'].get(key);
  
  if (!cached) {
    return { cached: false };
  }
  
  const now = Date.now();
  const age = Math.round((now - cached.timestamp) / 1000);
  const ttl = Math.round((cached.expiresAt - now) / 1000);
  
  return {
    cached: true,
    age,
    ttl: Math.max(0, ttl),
  };
}
