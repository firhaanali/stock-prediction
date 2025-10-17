/**
 * IDX (Indonesia Stock Exchange) Tick Size Rules
 * 
 * Tick size is the minimum price movement for stocks.
 * BEI has specific rules based on price ranges:
 */

export interface TickSizeRule {
  minPrice: number;
  maxPrice: number;
  tickSize: number;
}

/**
 * IDX Tick Size Rules (as per BEI regulations)
 */
export const IDX_TICK_SIZE_RULES: TickSizeRule[] = [
  { minPrice: 0, maxPrice: 200, tickSize: 1 },           // < Rp 200: tick Rp 1
  { minPrice: 200, maxPrice: 500, tickSize: 2 },         // Rp 200-500: tick Rp 2
  { minPrice: 500, maxPrice: 2000, tickSize: 5 },        // Rp 500-2.000: tick Rp 5
  { minPrice: 2000, maxPrice: 5000, tickSize: 10 },      // Rp 2.000-5.000: tick Rp 10
  { minPrice: 5000, maxPrice: Infinity, tickSize: 25 },  // > Rp 5.000: tick Rp 25
];

/**
 * Get the appropriate tick size for a given price
 * 
 * @param price - The stock price
 * @returns The tick size (minimum price movement)
 * 
 * @example
 * getTickSize(150)    // returns 1  (price < 200)
 * getTickSize(700)    // returns 5  (price in 500-2000 range)
 * getTickSize(10000)  // returns 25 (price > 5000)
 */
export function getTickSize(price: number): number {
  // Handle invalid prices
  if (!price || price <= 0) return 1;
  
  // Find the appropriate tick size rule
  for (const rule of IDX_TICK_SIZE_RULES) {
    if (price >= rule.minPrice && price < rule.maxPrice) {
      return rule.tickSize;
    }
  }
  
  // Default to Rp 25 for very high prices
  return 25;
}

/**
 * Round a price to the nearest valid tick
 * 
 * @param price - The price to round
 * @param direction - Optional rounding direction ('up', 'down', or 'nearest')
 * @returns The rounded price
 * 
 * @example
 * roundToTick(703, 'nearest')  // returns 705 (tick=5)
 * roundToTick(703, 'up')       // returns 705
 * roundToTick(703, 'down')     // returns 700
 * roundToTick(152.7)           // returns 153 (tick=1)
 * roundToTick(10037)           // returns 10050 (tick=25)
 */
export function roundToTick(
  price: number, 
  direction: 'up' | 'down' | 'nearest' = 'nearest'
): number {
  if (!price || price <= 0) return 0;
  
  const tickSize = getTickSize(price);
  
  switch (direction) {
    case 'up':
      return Math.ceil(price / tickSize) * tickSize;
    case 'down':
      return Math.floor(price / tickSize) * tickSize;
    case 'nearest':
    default:
      return Math.round(price / tickSize) * tickSize;
  }
}

/**
 * Add a tick movement to a price (respecting tick size rules)
 * 
 * @param price - The base price
 * @param ticks - Number of ticks to add (can be negative)
 * @returns The new price
 * 
 * @example
 * addTicks(700, 1)    // returns 705 (700 + 5)
 * addTicks(700, -1)   // returns 695 (700 - 5)
 * addTicks(150, 3)    // returns 153 (150 + 3*1)
 * addTicks(10000, 2)  // returns 10050 (10000 + 2*25)
 */
export function addTicks(price: number, ticks: number): number {
  if (!price || price <= 0) return 0;
  
  const tickSize = getTickSize(price);
  const newPrice = price + (ticks * tickSize);
  
  // Ensure the new price also follows its own tick size
  return roundToTick(newPrice, ticks >= 0 ? 'up' : 'down');
}

/**
 * Calculate the number of ticks between two prices
 * 
 * @param fromPrice - Starting price
 * @param toPrice - Ending price
 * @returns Number of ticks (can be fractional if prices span multiple tick zones)
 * 
 * @example
 * getTicksBetween(700, 710)  // returns 2 (2 ticks of 5)
 * getTicksBetween(150, 153)  // returns 3 (3 ticks of 1)
 */
export function getTicksBetween(fromPrice: number, toPrice: number): number {
  if (!fromPrice || !toPrice || fromPrice <= 0 || toPrice <= 0) return 0;
  
  const tickSize = getTickSize(fromPrice);
  const priceDiff = toPrice - fromPrice;
  
  return priceDiff / tickSize;
}

/**
 * Validate if a price follows the correct tick size
 * 
 * @param price - The price to validate
 * @returns true if the price is valid, false otherwise
 * 
 * @example
 * isValidTick(705)   // returns true (follows tick=5)
 * isValidTick(703)   // returns false (doesn't follow tick=5)
 * isValidTick(10050) // returns true (follows tick=25)
 */
export function isValidTick(price: number): boolean {
  if (!price || price <= 0) return false;
  
  const tickSize = getTickSize(price);
  const rounded = roundToTick(price);
  
  return Math.abs(price - rounded) < 0.01; // Allow tiny floating point errors
}

/**
 * Generate realistic price movement with proper tick size
 * 
 * @param basePrice - Starting price
 * @param volatility - Volatility factor (0-1, default 0.01 = 1%)
 * @param trend - Trend direction (-1 to 1, default 0 = neutral)
 * @returns A realistic price with proper tick size
 * 
 * @example
 * generateRealisticPrice(700, 0.02, 0.5)  
 * // Returns something like 710 or 715 (respects tick=5, with upward trend)
 */
export function generateRealisticPrice(
  basePrice: number,
  volatility: number = 0.01,
  trend: number = 0
): number {
  if (!basePrice || basePrice <= 0) return 0;
  
  // Generate random movement
  const randomFactor = (Math.random() - 0.5) * 2; // -1 to 1
  const trendFactor = trend; // -1 to 1
  const combinedFactor = (randomFactor + trendFactor) / 2;
  
  // Calculate price change
  const maxChange = basePrice * volatility;
  const priceChange = maxChange * combinedFactor;
  const newPrice = basePrice + priceChange;
  
  // Round to proper tick size
  return roundToTick(newPrice);
}

/**
 * Generate a realistic price series with proper tick sizes
 * 
 * @param startPrice - Starting price
 * @param points - Number of data points
 * @param volatility - Volatility factor (0-1)
 * @param overallTrend - Overall trend direction (-1 to 1)
 * @returns Array of realistic prices
 * 
 * @example
 * generateRealisticPriceSeries(700, 10, 0.01, 0.3)
 * // Returns [700, 705, 705, 710, 710, 715, 720, 715, 720, 725]
 */
export function generateRealisticPriceSeries(
  startPrice: number,
  points: number,
  volatility: number = 0.01,
  overallTrend: number = 0
): number[] {
  if (!startPrice || startPrice <= 0 || points <= 0) return [];
  
  const prices: number[] = [roundToTick(startPrice)];
  
  for (let i = 1; i < points; i++) {
    const prevPrice = prices[i - 1];
    
    // Add some momentum (previous movement influences next movement)
    const momentum = i > 1 ? (prices[i - 1] - prices[i - 2]) / prices[i - 2] : 0;
    const trendWithMomentum = (overallTrend + momentum * 0.3) / 1.3;
    
    // Generate next price
    const nextPrice = generateRealisticPrice(
      prevPrice,
      volatility,
      trendWithMomentum
    );
    
    prices.push(nextPrice);
  }
  
  return prices;
}

/**
 * Format tick size information for display
 * 
 * @param price - The stock price
 * @returns Human-readable tick size info
 * 
 * @example
 * getTickSizeInfo(700)
 * // Returns "Tick: Rp 5 (Range: Rp 500 - Rp 2.000)"
 */
export function getTickSizeInfo(price: number): string {
  const tickSize = getTickSize(price);
  const rule = IDX_TICK_SIZE_RULES.find(
    r => price >= r.minPrice && price < r.maxPrice
  );
  
  if (!rule) return `Tick: Rp ${tickSize}`;
  
  const maxPriceStr = rule.maxPrice === Infinity 
    ? 'above' 
    : `Rp ${rule.maxPrice.toLocaleString('id-ID')}`;
    
  return `Tick: Rp ${tickSize} (Range: Rp ${rule.minPrice.toLocaleString('id-ID')} - ${maxPriceStr})`;
}

/**
 * Calculate realistic support and resistance levels based on tick size
 * 
 * @param price - Current price
 * @param levels - Number of levels to calculate
 * @returns Object with support and resistance arrays
 * 
 * @example
 * getSupportResistanceLevels(700, 3)
 * // Returns { support: [695, 690, 685], resistance: [705, 710, 715] }
 */
export function getSupportResistanceLevels(
  price: number,
  levels: number = 3
): { support: number[]; resistance: number[] } {
  if (!price || price <= 0 || levels <= 0) {
    return { support: [], resistance: [] };
  }
  
  const tickSize = getTickSize(price);
  const basePrice = roundToTick(price);
  
  // For psychological levels, use multiples of 5 ticks
  const tickMultiplier = 5;
  
  const support: number[] = [];
  const resistance: number[] = [];
  
  for (let i = 1; i <= levels; i++) {
    support.push(roundToTick(basePrice - (i * tickMultiplier * tickSize)));
    resistance.push(roundToTick(basePrice + (i * tickMultiplier * tickSize)));
  }
  
  return { support, resistance };
}

/**
 * Adjust prediction confidence based on tick size accuracy
 * Higher confidence for predictions that follow tick rules properly
 * 
 * @param predictedPrice - The predicted price
 * @param baseConfidence - Base confidence score (0-1)
 * @returns Adjusted confidence score
 */
export function adjustConfidenceByTickAccuracy(
  predictedPrice: number,
  baseConfidence: number
): number {
  if (!isValidTick(predictedPrice)) {
    // Reduce confidence if prediction doesn't follow tick rules
    return baseConfidence * 0.85;
  }
  
  return baseConfidence;
}
