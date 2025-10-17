/**
 * Adaptive Refresh Utility
 * Smart auto-refresh system yang menyesuaikan interval berdasarkan:
 * - Market status (open/closed)
 * - Page visibility (active/inactive tab)
 * - Day of week (weekday/weekend)
 * 
 * Mirip behavior Stockbit/Ajaib untuk UX yang lebih real-time
 */

type RefreshCallback = () => void | Promise<void>;

interface AdaptiveRefreshOptions {
  // Callback function yang akan dipanggil untuk refresh
  onRefresh: RefreshCallback;
  
  // Interval saat market BUKA (milliseconds) - default 5 detik
  marketOpenInterval?: number;
  
  // Interval saat market TUTUP (milliseconds) - default 30 detik
  marketClosedInterval?: number;
  
  // Interval saat tab TIDAK aktif (milliseconds) - default 60 detik
  inactiveTabInterval?: number;
  
  // Enable/disable completely - default true
  enabled?: boolean;
}

interface MarketHours {
  open: number;  // Minutes from midnight (e.g., 540 = 09:00)
  close: number; // Minutes from midnight (e.g., 950 = 15:50)
}

// IDX Market hours: 09:00 - 15:50
const MARKET_HOURS: MarketHours = {
  open: 9 * 60,      // 540 minutes = 09:00
  close: 15 * 60 + 50 // 950 minutes = 15:50
};

/**
 * Check if market is currently open
 */
export function isMarketOpen(): boolean {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday, 6 = Saturday
  
  // Weekend check (Saturday=6, Sunday=0)
  if (day === 0 || day === 6) {
    return false;
  }
  
  // Check time
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes >= MARKET_HOURS.open && currentMinutes <= MARKET_HOURS.close;
}

/**
 * Check if current day is a trading day
 */
export function isTradingDay(): boolean {
  const day = new Date().getDay();
  return day >= 1 && day <= 5; // Monday to Friday
}

/**
 * Get minutes until market opens (returns 0 if already open or past close)
 */
export function getMinutesUntilMarketOpen(): number {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  if (currentMinutes < MARKET_HOURS.open) {
    return MARKET_HOURS.open - currentMinutes;
  }
  
  return 0;
}

/**
 * Get minutes until market closes (returns 0 if already closed)
 */
export function getMinutesUntilMarketClose(): number {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  if (currentMinutes < MARKET_HOURS.close) {
    return MARKET_HOURS.close - currentMinutes;
  }
  
  return 0;
}

/**
 * Adaptive Refresh Manager Class
 */
export class AdaptiveRefreshManager {
  private intervalId: NodeJS.Timeout | null = null;
  private options: Required<AdaptiveRefreshOptions>;
  private isPageVisible: boolean = true;
  private currentInterval: number = 5000;
  
  constructor(options: AdaptiveRefreshOptions) {
    this.options = {
      onRefresh: options.onRefresh,
      marketOpenInterval: options.marketOpenInterval ?? 5000,      // 5 seconds
      marketClosedInterval: options.marketClosedInterval ?? 30000, // 30 seconds
      inactiveTabInterval: options.inactiveTabInterval ?? 60000,   // 60 seconds
      enabled: options.enabled ?? true,
    };
    
    // Setup page visibility listener
    this.setupVisibilityListener();
    
    // Start if enabled
    if (this.options.enabled) {
      this.start();
    }
  }
  
  /**
   * Setup page visibility detection
   */
  private setupVisibilityListener() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.isPageVisible = !document.hidden;
        
        // Restart with appropriate interval when visibility changes
        if (this.options.enabled) {
          this.restart();
        }
      });
    }
  }
  
  /**
   * Calculate appropriate refresh interval based on current conditions
   */
  private calculateInterval(): number {
    // If tab is not visible, use slow interval
    if (!this.isPageVisible) {
      return this.options.inactiveTabInterval;
    }
    
    // If not a trading day (weekend), use very slow interval
    if (!isTradingDay()) {
      return this.options.marketClosedInterval * 2; // 60 seconds on weekends
    }
    
    // If market is open, use fast interval
    if (isMarketOpen()) {
      return this.options.marketOpenInterval;
    }
    
    // Market is closed but it's a weekday, use normal closed interval
    return this.options.marketClosedInterval;
  }
  
  /**
   * Start the refresh cycle
   */
  public start() {
    if (this.intervalId) {
      return; // Already running
    }
    
    // Initial refresh
    this.executeRefresh();
    
    // Setup recurring refresh
    this.scheduleNext();
  }
  
  /**
   * Schedule next refresh
   */
  private scheduleNext() {
    // Clear existing
    if (this.intervalId) {
      clearTimeout(this.intervalId);
    }
    
    // Calculate new interval
    this.currentInterval = this.calculateInterval();
    
    // Schedule next refresh
    this.intervalId = setTimeout(() => {
      this.executeRefresh();
      this.scheduleNext(); // Recursive scheduling for adaptive intervals
    }, this.currentInterval);
  }
  
  /**
   * Execute the refresh callback
   */
  private async executeRefresh() {
    try {
      await this.options.onRefresh();
    } catch (error) {
      console.error('Refresh callback error:', error);
    }
  }
  
  /**
   * Stop the refresh cycle
   */
  public stop() {
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }
  }
  
  /**
   * Restart with recalculated interval
   */
  public restart() {
    this.stop();
    this.start();
  }
  
  /**
   * Force immediate refresh (doesn't affect schedule)
   */
  public async forceRefresh() {
    await this.executeRefresh();
  }
  
  /**
   * Get current refresh interval being used
   */
  public getCurrentInterval(): number {
    return this.currentInterval;
  }
  
  /**
   * Get status info
   */
  public getStatus() {
    return {
      isRunning: this.intervalId !== null,
      currentInterval: this.currentInterval,
      isPageVisible: this.isPageVisible,
      isMarketOpen: isMarketOpen(),
      isTradingDay: isTradingDay(),
      minutesUntilOpen: getMinutesUntilMarketOpen(),
      minutesUntilClose: getMinutesUntilMarketClose(),
    };
  }
}

/**
 * React Hook for Adaptive Refresh
 * Usage:
 * 
 * useAdaptiveRefresh({
 *   onRefresh: async () => {
 *     await fetchStockData();
 *   },
 *   marketOpenInterval: 5000,  // 5s when market open
 *   marketClosedInterval: 30000 // 30s when market closed
 * });
 */
export function useAdaptiveRefresh(options: AdaptiveRefreshOptions) {
  // This will be used in React components
  // For now, return the manager for manual control
  return new AdaptiveRefreshManager(options);
}

/**
 * Get human-readable refresh status
 */
export function getRefreshStatusText(): string {
  if (!isTradingDay()) {
    return '🌙 Weekend - Updates setiap 60 detik';
  }
  
  if (isMarketOpen()) {
    return '🔴 Market Buka - Updates setiap 5 detik';
  }
  
  const minutesUntilOpen = getMinutesUntilMarketOpen();
  if (minutesUntilOpen > 0) {
    const hours = Math.floor(minutesUntilOpen / 60);
    const mins = minutesUntilOpen % 60;
    return `⏰ Market buka dalam ${hours}j ${mins}m - Updates setiap 30 detik`;
  }
  
  return '🌙 Market Tutup - Updates setiap 30 detik';
}

/**
 * Simple hook for use in React components
 */
export function createAdaptiveRefresh(callback: RefreshCallback, deps: any[] = []) {
  if (typeof window === 'undefined') {
    return { cleanup: () => {}, manager: null };
  }
  
  const manager = new AdaptiveRefreshManager({
    onRefresh: callback,
    marketOpenInterval: 5000,   // 5 seconds when market open
    marketClosedInterval: 30000, // 30 seconds when market closed
    inactiveTabInterval: 60000,  // 60 seconds when tab inactive
    enabled: true
  });
  
  return {
    cleanup: () => manager.stop(),
    manager
  };
}
