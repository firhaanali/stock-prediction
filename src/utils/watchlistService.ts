// Watchlist & Portfolio Management Service
// Stores data in localStorage for persistence

export interface WatchlistStock {
  code: string;
  name: string;
  addedAt: string;
  buyPrice?: number; // Optional: For portfolio tracking
  quantity?: number; // Optional: For portfolio tracking
}

export interface PortfolioStats {
  totalValue: number;
  totalCost: number;
  totalGain: number;
  totalGainPercent: number;
  stockCount: number;
}

const WATCHLIST_KEY = 'stockvision_watchlist';
const PORTFOLIO_KEY = 'stockvision_portfolio';

// Watchlist Functions
export function getWatchlist(): WatchlistStock[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(WATCHLIST_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading watchlist:', error);
    return [];
  }
}

export function addToWatchlist(stock: WatchlistStock): boolean {
  try {
    const watchlist = getWatchlist();
    
    // Check if already exists
    if (watchlist.some(s => s.code === stock.code)) {
      return false; // Already in watchlist
    }
    
    watchlist.push({
      ...stock,
      addedAt: new Date().toISOString()
    });
    
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    
    // Dispatch event for other components to react
    window.dispatchEvent(new CustomEvent('watchlist-updated', { 
      detail: { action: 'add', stock } 
    }));
    
    return true;
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    return false;
  }
}

export function removeFromWatchlist(stockCode: string): boolean {
  try {
    const watchlist = getWatchlist();
    const filtered = watchlist.filter(s => s.code !== stockCode);
    
    if (filtered.length === watchlist.length) {
      return false; // Stock not found
    }
    
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(filtered));
    
    window.dispatchEvent(new CustomEvent('watchlist-updated', { 
      detail: { action: 'remove', stockCode } 
    }));
    
    return true;
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    return false;
  }
}

export function isInWatchlist(stockCode: string): boolean {
  const watchlist = getWatchlist();
  return watchlist.some(s => s.code === stockCode);
}

export function clearWatchlist(): void {
  localStorage.removeItem(WATCHLIST_KEY);
  window.dispatchEvent(new CustomEvent('watchlist-updated', { 
    detail: { action: 'clear' } 
  }));
}

// Portfolio Functions (Optional - for tracking buy prices)
export function addToPortfolio(stock: WatchlistStock & { buyPrice: number; quantity: number }): boolean {
  try {
    const portfolio = getWatchlist(); // Portfolio uses same storage initially
    
    // Update if exists, add if new
    const existingIndex = portfolio.findIndex(s => s.code === stock.code);
    
    if (existingIndex >= 0) {
      portfolio[existingIndex] = {
        ...portfolio[existingIndex],
        buyPrice: stock.buyPrice,
        quantity: stock.quantity
      };
    } else {
      portfolio.push({
        ...stock,
        addedAt: new Date().toISOString()
      });
    }
    
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(portfolio));
    
    window.dispatchEvent(new CustomEvent('watchlist-updated', { 
      detail: { action: 'update-portfolio', stock } 
    }));
    
    return true;
  } catch (error) {
    console.error('Error updating portfolio:', error);
    return false;
  }
}

export function calculatePortfolioStats(currentPrices: Record<string, number>): PortfolioStats {
  const watchlist = getWatchlist();
  
  let totalValue = 0;
  let totalCost = 0;
  let stockCount = 0;
  
  watchlist.forEach(stock => {
    if (stock.buyPrice && stock.quantity) {
      const currentPrice = currentPrices[stock.code] || stock.buyPrice;
      totalValue += currentPrice * stock.quantity;
      totalCost += stock.buyPrice * stock.quantity;
      stockCount++;
    }
  });
  
  const totalGain = totalValue - totalCost;
  const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;
  
  return {
    totalValue,
    totalCost,
    totalGain,
    totalGainPercent,
    stockCount
  };
}

// Export watchlist as JSON
export function exportWatchlist(): string {
  const watchlist = getWatchlist();
  return JSON.stringify(watchlist, null, 2);
}

// Import watchlist from JSON
export function importWatchlist(jsonData: string): boolean {
  try {
    const imported = JSON.parse(jsonData);
    
    if (!Array.isArray(imported)) {
      throw new Error('Invalid watchlist format');
    }
    
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(imported));
    
    window.dispatchEvent(new CustomEvent('watchlist-updated', { 
      detail: { action: 'import' } 
    }));
    
    return true;
  } catch (error) {
    console.error('Error importing watchlist:', error);
    return false;
  }
}

// Get watchlist statistics
export function getWatchlistStats() {
  const watchlist = getWatchlist();
  
  return {
    total: watchlist.length,
    withPortfolio: watchlist.filter(s => s.buyPrice && s.quantity).length,
    watchOnly: watchlist.filter(s => !s.buyPrice || !s.quantity).length
  };
}
