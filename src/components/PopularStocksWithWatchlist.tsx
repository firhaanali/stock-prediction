import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { INDONESIAN_STOCKS, fetchStockQuote, formatIDR, type StockQuote } from '../utils/stockService';
import { AddToWatchlistButton } from './AddToWatchlistButton';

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
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadPopularStocks();
  }, []);

  const loadPopularStocks = async () => {
    setLoading(true);
    
    try {
      // Get trending stocks (simulate API call)
      const trendingSymbols = [
        'BBCA', 'BBRI', 'BMRI', 'TLKM', 'ASII', 
        'UNVR', 'ICBP', 'GGRM', 'KLBF', 'INDF'
      ];
      
      const stockData = await Promise.allSettled(
        trendingSymbols.map(async (symbol) => {
          const stock = INDONESIAN_STOCKS.find(s => s.code === symbol);
          if (!stock) return null;
          
          const quote = await fetchStockQuote(symbol + '.JK');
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
      
      // Sort by absolute change percentage
      validStocks.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
      
      setPopularStocks(validStocks.slice(0, 8));
    } catch (error) {
      console.error('Error loading popular stocks:', error);
    } finally {
      setLoading(false);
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
              <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-600 rounded-xl blur-md opacity-60 pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
            </div>
            <h3 className="text-slate-900 dark:text-slate-100">Saham Trending</h3>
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
      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 via-transparent to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-600 rounded-xl blur-md opacity-60 animate-pulse-slow pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                <Flame className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h2 className="text-slate-900 dark:text-slate-100">Saham Trending</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Paling banyak dicari hari ini</p>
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
          {popularStocks.map((stock) => {
            const isPositive = stock.change >= 0;
            const stockCode = stock.symbol.replace('.JK', '');
            
            return (
              <div
                key={stock.symbol}
                onClick={() => onStockClick?.(stockCode)}
                className="glass-card glass-card-hover p-3.5 min-w-[170px] cursor-pointer flex-shrink-0 border-slate-200/40 relative overflow-hidden text-left group/card"
              >
                <div className="absolute top-2 right-2 opacity-0 group-hover/card:opacity-100 transition-opacity z-10">
                  <AddToWatchlistButton stockCode={stockCode} stockName={stock.name} size="icon" />
                </div>
                
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <p className="text-slate-900 dark:text-slate-100 tracking-tight">{stockCode}</p>
                    <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">{formatIDR(stock.price)}</p>
                  </div>
                  <MiniChart isPositive={isPositive} />
                </div>
                
                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700">
                  <p className={`text-xs ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(0)}
                  </p>
                  <p className={`text-xs ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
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