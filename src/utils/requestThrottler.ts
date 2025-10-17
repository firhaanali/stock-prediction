/**
 * Request Throttler - Prevents API rate limiting
 * 
 * Features:
 * - Queue-based request management
 * - Configurable delay between requests
 * - Priority queue support
 * - Concurrent request limiting
 * - Auto-retry on rate limit errors
 */

interface QueuedRequest<T> {
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: any) => void;
  priority: number;
  retries: number;
}

class RequestThrottler {
  private queue: QueuedRequest<any>[] = [];
  private processing = false;
  private activeRequests = 0;
  
  // Configuration
  private readonly delayBetweenRequests = 400; // 400ms between requests = max 2.5 req/sec (safer)
  private readonly maxConcurrent = 2; // Max 2 concurrent requests (safer)
  private readonly maxRetries = 3; // Retry up to 3 times on rate limit
  
  /**
   * Add request to queue with priority
   * Higher priority = executed first
   */
  async enqueue<T>(
    fn: () => Promise<T>,
    priority: number = 0
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        fn,
        resolve,
        reject,
        priority,
        retries: 0,
      });
      
      // Sort by priority (higher first)
      this.queue.sort((a, b) => b.priority - a.priority);
      
      // Start processing if not already running
      if (!this.processing) {
        this.processQueue();
      }
    });
  }
  
  /**
   * Process queued requests with throttling
   */
  private async processQueue() {
    if (this.processing) return;
    this.processing = true;
    
    while (this.queue.length > 0 || this.activeRequests > 0) {
      // Wait if max concurrent requests reached
      if (this.activeRequests >= this.maxConcurrent) {
        await this.delay(50);
        continue;
      }
      
      // Get next request from queue
      const request = this.queue.shift();
      if (!request) {
        // No more queued requests, but wait for active ones
        if (this.activeRequests > 0) {
          await this.delay(50);
          continue;
        }
        break;
      }
      
      // Execute request
      this.executeRequest(request);
      
      // Delay before next request (throttling)
      if (this.queue.length > 0) {
        await this.delay(this.delayBetweenRequests);
      }
    }
    
    this.processing = false;
  }
  
  /**
   * Execute a single request with error handling
   */
  private async executeRequest<T>(request: QueuedRequest<T>) {
    this.activeRequests++;
    
    try {
      const result = await request.fn();
      request.resolve(result);
    } catch (error: any) {
      // Check if rate limited or HTTP 500
      const isRateLimited = 
        error?.message?.includes('Rate limited') ||
        error?.message?.includes('Too Many Requests') ||
        error?.message?.includes('429') ||
        error?.message?.includes('500');
      
      // Retry on rate limit (with exponential backoff)
      if (isRateLimited && request.retries < this.maxRetries) {
        request.retries++;
        const backoffDelay = Math.pow(2, request.retries) * 2000; // 4s, 8s, 16s (longer delays)
        
        // Silent retry - no console spam
        
        // Re-queue with delay
        await this.delay(backoffDelay);
        this.queue.unshift(request); // Add to front of queue
      } else {
        // Max retries exceeded or other error
        request.reject(error);
      }
    } finally {
      this.activeRequests--;
    }
  }
  
  /**
   * Utility: Promise-based delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Get queue status
   */
  getStatus() {
    return {
      queued: this.queue.length,
      active: this.activeRequests,
      processing: this.processing,
    };
  }
  
  /**
   * Clear queue (for cleanup)
   */
  clear() {
    this.queue = [];
  }
}

// Singleton instance
export const requestThrottler = new RequestThrottler();

/**
 * Wrap API call with throttling
 * 
 * @param fn - Function that returns a Promise
 * @param priority - Higher priority = executed first (default: 0)
 * @returns Promise with the result
 * 
 * @example
 * const quote = await throttledRequest(() => fetchStockQuote('BBCA.JK'), 10);
 */
export async function throttledRequest<T>(
  fn: () => Promise<T>,
  priority: number = 0
): Promise<T> {
  return requestThrottler.enqueue(fn, priority);
}

/**
 * Priority levels for common use cases
 */
export const RequestPriority = {
  CRITICAL: 100,  // User-initiated actions (button clicks)
  HIGH: 50,       // Visible data (current page)
  NORMAL: 0,      // Background refresh
  LOW: -50,       // Pre-fetch, cache warming
} as const;
