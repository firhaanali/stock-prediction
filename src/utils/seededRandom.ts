/**
 * Seeded Random Number Generator
 * Ensures consistent predictions for the same stock on the same day
 * Uses Mulberry32 algorithm for high-quality pseudo-random numbers
 */

class SeededRandom {
  private seed: number;
  
  constructor(seed: string | number) {
    // Convert string seed to number
    if (typeof seed === 'string') {
      this.seed = this.hashString(seed);
    } else {
      this.seed = seed;
    }
  }
  
  /**
   * Hash string to number (simple hash function)
   */
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
  
  /**
   * Mulberry32 - Fast, high-quality PRNG
   * Returns a number between 0 and 1 (like Math.random())
   */
  next(): number {
    let t = this.seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  
  /**
   * Random number in range [min, max)
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
  
  /**
   * Random integer in range [min, max]
   */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }
  
  /**
   * Reset seed
   */
  reset(seed: string | number) {
    if (typeof seed === 'string') {
      this.seed = this.hashString(seed);
    } else {
      this.seed = seed;
    }
  }
}

/**
 * Create a seeded random generator for stock predictions
 * Seed format: "SYMBOL-YYYYMMDD-HHMM" (rounded to nearest 30 minutes)
 * This ensures predictions are consistent within the same 30-minute window
 */
export function createStockRandomGenerator(
  symbol: string, 
  date: Date = new Date()
): SeededRandom {
  // Round to nearest 30 minutes for semi-stable predictions
  const roundedDate = new Date(date);
  const minutes = roundedDate.getMinutes();
  const roundedMinutes = Math.floor(minutes / 30) * 30;
  roundedDate.setMinutes(roundedMinutes, 0, 0);
  
  // Create seed string: "SYMBOL-YYYYMMDD-HHMM"
  const year = roundedDate.getFullYear();
  const month = String(roundedDate.getMonth() + 1).padStart(2, '0');
  const day = String(roundedDate.getDate()).padStart(2, '0');
  const hour = String(roundedDate.getHours()).padStart(2, '0');
  const min = String(roundedMinutes).padStart(2, '0');
  
  const seedString = `${symbol}-${year}${month}${day}-${hour}${min}`;
  
  return new SeededRandom(seedString);
}

/**
 * Create a seeded random generator for intraday predictions
 * Uses only date (not time) for full-day consistency
 */
export function createIntradayRandomGenerator(
  symbol: string,
  date: Date = new Date()
): SeededRandom {
  // Create seed string: "SYMBOL-YYYYMMDD"
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const seedString = `${symbol}-${year}${month}${day}`;
  
  return new SeededRandom(seedString);
}

export { SeededRandom };
