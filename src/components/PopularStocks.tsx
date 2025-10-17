import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { INDONESIAN_STOCKS, fetchStockQuote, formatIDR, RequestPriority, type StockQuote } from '../utils/stockService';
import { AddToWatchlistButton } from './AddToWatchlistButton';
import { AdaptiveRefreshManager } from '../utils/adaptiveRefresh';
import { RefreshStatusIndicator } from './RefreshStatusIndicator';

interface PopularStockData extends StockQuote {
  name: string;
  sector: string;
}

interface PopularStocksProps {
  onStockClick?: (stockCode: string) => void;
}

// Generate mini chart data for visualization
function generateMiniChartPath(isPositive: boolean): string {
  const points = 8;
  const width = 60;
  const height = 30;
  const data = [];
  
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * width;
    const randomness = Math.random() * 15 - 7.5;
    const trend = isPositive ? (i / points) * 15 : -(i / points) * 15;
    const y = height / 2 + randomness + trend;
    data.push({ x, y: Math.max(5, Math.min(height - 5, y)) });
  }
  
  const pathD = data.map((point, i) => 
    `${i === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
  ).join(' ');
  
  return pathD;
}

function MiniChart({ isPositive }: { isPositive: boolean }) {
  const path = generateMiniChartPath(isPositive);
  const color = isPositive ? '#10b981' : '#ef4444';
  
  return (
    <svg width="60" height="30" className="opacity-70">
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PopularStocks({ onStockClick }: PopularStocksProps) {
  const [popularStocks, setPopularStocks] = useState<PopularStockData[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedStocks, setUpdatedStocks] = useState<Set<string>>(new Set()); // Track which stocks just updated
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadPopularStocks();
    
    // ✅ Adaptive refresh with longer intervals to reduce API pressure
    const refreshManager = new AdaptiveRefreshManager({
      onRefresh: refreshStockPrices, // ✅ Changed: only refresh prices!
      marketOpenInterval: 120000,  // 2 menit saat market buka (reduced to avoid rate limit)
      marketClosedInterval: 300000, // 5 menit saat market tutup
      inactiveTabInterval: 600000,  // 10 menit saat tab tidak aktif
    });
    
    return () => refreshManager.stop();
  }, []);

  const loadPopularStocks = async () => {
    setLoading(true);
    
    try {
      // Get a diverse selection of top stocks (reduced to 20 to avoid rate limiting)
      const selectedSymbols = [
        // Top 5 Blue chips
        'BBCA', 'BBRI', 'BMRI', 'TLKM', 'ASII',
        // Top 5 Consumer goods
        'UNVR', 'ICBP', 'GGRM', 'KLBF', 'INDF',
        // Top 5 Mining & Energy
        'ADRO', 'PTBA', 'ITMG', 'ANTM', 'INCO',
        // Top 5 Tech & Services
        'GOTO', 'BUKA', 'EMTK', 'EXCL', 'ISAT'
      ];
      
      // ✅ Use HIGH priority for initial visible stocks (silent mode to avoid error spam)
      const stockData = await Promise.allSettled(
        selectedSymbols.map(async (symbol) => {
          const stock = INDONESIAN_STOCKS.find(s => s.symbol === symbol);
          if (!stock) return null;
          
          // ✅ Silent mode even on initial load (Promise.allSettled handles failures gracefully)
          const quote = await fetchStockQuote(symbol + '.JK', true, RequestPriority.HIGH);
          return {
            ...quote,
            name: stock.name,
            sector: stock.sector
          };
        })
      );
      
      const validStocks = stockData
        .filter((result): result is PromiseFulfilledResult<PopularStockData> => 
          result.status === 'fulfilled' && result.value !== null
        )
        .map(result => result.value);
      
      // Sort by gain (highest positive changePercent first) - TOP GAINERS
      validStocks.sort((a, b) => b.changePercent - a.changePercent);
      
      // Take top 10 gainers
      setPopularStocks(validStocks.slice(0, 10));
    } catch (error) {
      console.error('Error loading popular stocks:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ NEW: Refresh only prices (lightweight, no loading state)
  const refreshStockPrices = async () => {
    if (popularStocks.length === 0) return; // Skip if no stocks loaded yet
    
    try {
      // Fetch updated quotes for current stocks only (silent mode + low priority to avoid rate limiting)
      const updates = await Promise.allSettled(
        popularStocks.map(async (stock) => {
          const quote = await fetchStockQuote(stock.symbol, true, RequestPriority.LOW); // ✅ Silent + low priority
          return {
            symbol: stock.symbol,
            quote
          };
        })
      );
      
      const validUpdates = updates
        .filter((result): result is PromiseFulfilledResult<{ symbol: string; quote: StockQuote }> => 
          result.status === 'fulfilled'
        )
        .map(result => result.value);
      
      // Update stocks with new prices
      setPopularStocks(prevStocks => {
        const updated = new Set<string>();
        
        const newStocks = prevStocks.map(stock => {
          const update = validUpdates.find(u => u.symbol === stock.symbol);
          if (update) {
            // Check if price actually changed
            if (update.quote.price !== stock.price) {
              updated.add(stock.symbol);
            }
            
            return {
              ...stock,
              price: update.quote.price,
              change: update.quote.change,
              changePercent: update.quote.changePercent,
              volume: update.quote.volume,
              dayHigh: update.quote.dayHigh,
              dayLow: update.quote.dayLow,
              timestamp: update.quote.timestamp,
            };
          }
          return stock;
        });
        
        // Trigger animation for updated stocks
        if (updated.size > 0) {
          setUpdatedStocks(updated);
          setTimeout(() => setUpdatedStocks(new Set()), 1000); // Clear after 1 second
        }
        
        // Re-sort by gain after price updates
        return newStocks.sort((a, b) => b.changePercent - a.changePercent);
      });
    } catch (error) {
      // ✅ Silent error handling - graceful degradation (keep old prices)
    }
  };

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    
    const scrollAmount = 200;
    const newScrollLeft = direction === 'left' 
      ? scrollContainerRef.current.scrollLeft - scrollAmount
      : scrollContainerRef.current.scrollLeft + scrollAmount;
    
    scrollContainerRef.current.scrollTo({
      left: newScrollLeft,
      behavior: 'smooth'
    });
  };

  if (loading) {
    return (
      <div className="glass-card p-5 border-slate-200/40">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 to-green-600 rounded-xl blur-md opacity-60 pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-emerald-400 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
            </div>
            <h3 className="text-slate-900 dark:text-slate-100">Top Gainers 🚀</h3>
          </div>
        </div>
        <div className="flex gap-3 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 rounded-xl p-3 min-w-[170px] h-24 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5 border-slate-200/40 shadow-xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-transparent to-green-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 to-green-600 rounded-xl blur-md opacity-60 animate-pulse-slow pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-emerald-400 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-slate-900 dark:text-slate-100">Top Gainers 🚀</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Saham dengan kenaikan tertinggi hari ini</p>
              </div>
              <RefreshStatusIndicator showFullStatus={false} />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => scroll('left')}
              className="w-8 h-8 rounded-lg bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center hover:from-slate-200 hover:to-slate-100 dark:hover:from-slate-700 dark:hover:to-slate-600 transition-all shadow-sm"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="w-8 h-8 rounded-lg bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center hover:from-slate-200 hover:to-slate-100 dark:hover:from-slate-700 dark:hover:to-slate-600 transition-all shadow-sm"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </button>
          </div>
        </div>
        
        <div 
          ref={scrollContainerRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {popularStocks.map((stock, index) => {
            const isPositive = stock.change >= 0;
            const stockCode = stock.symbol.replace('.JK', '');
            const rank = index + 1;
            const isUpdated = updatedStocks.has(stock.symbol); // ✅ Check if price just updated
            
            // Medal colors for top 3
            const getMedalColor = (rank: number) => {
              if (rank === 1) return 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white';
              if (rank === 2) return 'bg-gradient-to-br from-gray-300 to-slate-400 text-white';
              if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-amber-600 text-white';
              return 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300';
            };
            
            return (
              <div
                key={stock.symbol}
                onClick={() => onStockClick?.(stockCode)}
                className={`glass-card glass-card-hover p-3.5 min-w-[170px] cursor-pointer flex-shrink-0 border-slate-200/40 relative overflow-hidden text-left group/card transition-all duration-300 ${
                  isUpdated ? 'ring-2 ring-emerald-500 dark:ring-emerald-400 shadow-lg shadow-emerald-500/20' : ''
                }`}
              >
                {/* Ranking Badge */}
                <div className="absolute top-2 left-2 z-10">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${getMedalColor(rank)} shadow-md`}>
                    {rank}
                  </div>
                </div>
                
                <div className="absolute top-2 right-2 opacity-0 group-hover/card:opacity-100 transition-opacity z-10">
                  <AddToWatchlistButton stockCode={stockCode} stockName={stock.name} size="icon" />
                </div>
                
                <div className="flex items-start justify-between mb-1 mt-6">
                  <div>
                    <p className="text-slate-900 dark:text-slate-100 tracking-tight">{stockCode}</p>
                    <p className={`text-slate-600 dark:text-slate-400 text-xs mt-0.5 transition-all duration-300 ${
                      isUpdated ? 'scale-110 text-emerald-600 dark:text-emerald-400 font-semibold' : ''
                    }`}>
                      {formatIDR(stock.price)}
                    </p>
                  </div>
                  <MiniChart isPositive={isPositive} />
                </div>
                
                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700">
                  <p className={`text-xs ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(0)}
                  </p>
                  <p className={`${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}