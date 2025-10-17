import { useState, useEffect } from 'react';
import { Search, TrendingUp, TrendingDown, Filter, ArrowUpDown, List, Grid, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { INDONESIAN_STOCKS, getAllSectors, formatIDR, RequestPriority } from '../utils/stockService';
import { getStockQuote } from '../utils/backendService';
import { AdaptiveRefreshManager } from '../utils/adaptiveRefresh';

interface StockWithPrice {
  symbol: string;
  name: string;
  sector: string;
  marketCap?: string;
  price?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  loading?: boolean;
}

interface StockListCardProps {
  onStockClick?: (stockCode: string) => void;
}

export function StockListCard({ onStockClick }: StockListCardProps) {
  const [stocks, setStocks] = useState<StockWithPrice[]>(
    INDONESIAN_STOCKS.map(s => ({ ...s, loading: true }))
  );
  const [filteredStocks, setFilteredStocks] = useState<StockWithPrice[]>(stocks);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'symbol' | 'price' | 'change'>('symbol');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [fetchedPages, setFetchedPages] = useState<Set<number>>(new Set());
  const itemsPerPage = 100; // Show 100 stocks per page

  const sectors = ['All', ...getAllSectors()];
  
  // Cache key for localStorage
  const CACHE_KEY = 'stocklist_cache';
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  
  // Load from cache on mount
  useEffect(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        const now = Date.now();
        if (now - timestamp < CACHE_DURATION) {
          // Cache is still valid
          setStocks(data);
          setFetchedPages(new Set([1])); // Mark page 1 as fetched from cache
          setLoading(false);
          return;
        }
      }
    } catch (error) {
      console.error('Failed to load cache:', error);
    }
  }, []);

  // Fetch prices for stocks on current page only (lazy loading)
  useEffect(() => {
    const fetchPagePrices = async (isRefresh = false) => {
      // Skip if page already fetched (unless it's a refresh)
      if (!isRefresh && fetchedPages.has(currentPage)) {
        setLoading(false);
        return;
      }

      if (!isRefresh) {
        setLoading(true);
      }
      
      // Calculate which stocks to fetch for current page
      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      const pageStocks = INDONESIAN_STOCKS.slice(startIndex, endIndex);
      
      const updatedStocks: StockWithPrice[] = [];
      
      // ✅ Fetch in smaller batches (10 stocks) to reduce rate limiting
      for (let i = 0; i < pageStocks.length; i += 10) {
        const batch = pageStocks.slice(i, i + 10);
        
        const batchPromises = batch.map(async (stock) => {
          try {
            // ✅ Silent mode + LOW priority during background fetch
            const quote = await getStockQuote(stock.symbol, true, RequestPriority.LOW);
            return {
              ...stock,
              price: quote.price,
              change: quote.change,
              changePercent: quote.changePercent,
              volume: quote.volume,
              loading: false,
            };
          } catch (error) {
            // ✅ Silently skip stocks that fail (404/500 from rate limiting)
            return null;
          }
        });

        const batchResults = await Promise.all(batchPromises);
        // Filter out null results (unavailable stocks)
        const validResults = batchResults.filter((stock): stock is NonNullable<typeof stock> => stock !== null);
        updatedStocks.push(...validResults);
        
        // Update stocks incrementally for immediate feedback
        setStocks(prevStocks => {
          const newStocks = [...prevStocks];
          updatedStocks.forEach(updated => {
            const index = newStocks.findIndex(s => s.symbol === updated.symbol);
            if (index !== -1) {
              newStocks[index] = updated;
            }
          });
          
          // Save to cache if page 1 (most frequently accessed)
          if (currentPage === 1 && updatedStocks.length === pageStocks.length) {
            try {
              const cacheData = {
                data: newStocks.slice(0, itemsPerPage), // Cache first 100 stocks
                timestamp: Date.now()
              };
              localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
            } catch (error) {
              console.error('Failed to save cache:', error);
            }
          }
          
          return newStocks;
        });
      }
      
      // Mark this page as fetched
      if (!isRefresh) {
        setFetchedPages(prev => new Set([...prev, currentPage]));
      }
      setLoading(false);
      
      // Pre-fetch next page in background for smoother experience
      if (!isRefresh) {
        const nextPage = currentPage + 1;
        const totalPossiblePages = Math.ceil(INDONESIAN_STOCKS.length / itemsPerPage);
        if (nextPage <= totalPossiblePages && !fetchedPages.has(nextPage)) {
          setTimeout(() => {
            const nextStartIndex = (nextPage - 1) * itemsPerPage;
            const nextEndIndex = nextStartIndex + itemsPerPage;
            const nextPageStocks = INDONESIAN_STOCKS.slice(nextStartIndex, nextEndIndex);
          
          // Fetch next page silently
          (async () => {
            const nextUpdated: StockWithPrice[] = [];
            for (let i = 0; i < nextPageStocks.length; i += 30) {
              const batch = nextPageStocks.slice(i, i + 30);
              const batchPromises = batch.map(async (stock) => {
                try {
                  // ✅ Silent mode for pre-fetch to avoid console spam
                  const quote = await getStockQuote(stock.symbol, true);
                  return { ...stock, price: quote.price, change: quote.change, changePercent: quote.changePercent, volume: quote.volume, loading: false };
                } catch (error) {
                  // ✅ Return stock without price if fetch fails
                  return { ...stock, loading: false };
                }
              });
              const batchResults = await Promise.all(batchPromises);
              nextUpdated.push(...batchResults);
            }
            
            setStocks(prevStocks => {
              const newStocks = [...prevStocks];
              nextUpdated.forEach(updated => {
                const index = newStocks.findIndex(s => s.symbol === updated.symbol);
                if (index !== -1) newStocks[index] = updated;
              });
              return newStocks;
            });
            setFetchedPages(prev => new Set([...prev, nextPage]));
          })();
        }, 1000); // Pre-fetch after 1 second
        }
      }
    };

    fetchPagePrices();
    
    // ✅ Adaptive refresh: 10s saat market buka (lebih lambat karena banyak stocks), 30s saat tutup
    const refreshManager = new AdaptiveRefreshManager({
      onRefresh: () => fetchPagePrices(true), // Pass true to indicate this is a refresh
      marketOpenInterval: 10000,   // 10 detik saat market buka (balance antara real-time & performance)
      marketClosedInterval: 30000, // 30 detik saat market tutup
      inactiveTabInterval: 60000,  // 60 detik saat tab tidak aktif
    });
    
    return () => refreshManager.stop();
  }, [currentPage, fetchedPages, itemsPerPage]);

  // Filter and sort stocks
  useEffect(() => {
    let filtered = [...stocks];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(
        stock =>
          stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
          stock.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Sector filter
    if (selectedSector !== 'All') {
      filtered = filtered.filter(stock => stock.sector === selectedSector);
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === 'symbol') {
        comparison = a.symbol.localeCompare(b.symbol);
      } else if (sortBy === 'price') {
        comparison = (a.price || 0) - (b.price || 0);
      } else if (sortBy === 'change') {
        comparison = (a.changePercent || 0) - (b.changePercent || 0);
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredStocks(filtered);
    // Don't reset page if just updating stock prices
    // Only reset when user actively changes filters
  }, [stocks, searchQuery, selectedSector, sortBy, sortOrder]);
  
  // Reset to page 1 when filters change (separate effect to avoid infinite loop)
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedSector, sortBy, sortOrder]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedStocks = filteredStocks.slice(startIndex, endIndex);

  const toggleSort = (column: 'symbol' | 'price' | 'change') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  return (
    <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="relative space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl blur-md opacity-60 pointer-events-none" />
                <div className="relative w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <List className="w-5 h-5 text-white" />
                </div>
              </div>
              <h2 className="text-primary-heading">Daftar Saham Indonesia</h2>
            </div>
            <div className="flex items-center gap-2 mt-2 ml-13">
              <p className="text-sm text-secondary-body">
                {filteredStocks.length} dari {stocks.length} saham • Halaman {currentPage} dari {totalPages}
              </p>
              {loading && (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span className="text-xs">Memuat harga...</span>
                </span>
              )}
              {!loading && fetchedPages.size > 0 && (
                <Badge variant="secondary" className="text-xs">
                  ⚡ {fetchedPages.size * itemsPerPage} saham dimuat
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cari kode atau nama saham..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Sector filter */}
          <div className="flex gap-2 overflow-x-auto pb-2 lg:pb-0">
            {sectors.slice(0, 6).map((sector) => (
              <Button
                key={sector}
                variant={selectedSector === sector ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSector(sector)}
                className="whitespace-nowrap"
              >
                {sector}
              </Button>
            ))}
          </div>

          {/* Sort */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleSort('symbol')}
              className="whitespace-nowrap"
            >
              <ArrowUpDown className="w-4 h-4 mr-1" />
              Simbol
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleSort('price')}
              className="whitespace-nowrap"
            >
              <ArrowUpDown className="w-4 h-4 mr-1" />
              Harga
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleSort('change')}
              className="whitespace-nowrap"
            >
              <ArrowUpDown className="w-4 h-4 mr-1" />
              Perubahan
            </Button>
          </div>
        </div>

        {/* Stock Grid/List */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 min-h-[500px]">
            {paginatedStocks.map((stock) => (
              <Card
                key={stock.symbol}
                className="glass-card glass-card-hover p-4 cursor-pointer border-slate-200/40"
                onClick={() => onStockClick?.(stock.symbol)}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-primary-heading">{stock.symbol}</p>
                      <p className="text-xs text-secondary-body line-clamp-1">{stock.name}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {stock.sector}
                    </Badge>
                  </div>

                  {stock.loading ? (
                    <div className="space-y-2">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse"></div>
                      <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded animate-pulse w-2/3"></div>
                    </div>
                  ) : stock.price ? (
                    <>
                      <div>
                        <p className="text-primary-heading">{formatIDR(stock.price)}</p>
                        <div className={`flex items-center gap-1 text-sm ${
                          (stock.changePercent || 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {(stock.changePercent || 0) >= 0 ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          <span>
                            {stock.changePercent && stock.changePercent >= 0 ? '+' : ''}
                            {stock.changePercent?.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-muted-body">
                        Vol: {stock.volume?.toLocaleString('id-ID')}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-muted-body">Data tidak tersedia</p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="min-h-[500px]">
            <div className="space-y-2">
              {paginatedStocks.map((stock) => (
                <Card
                  key={stock.symbol}
                  className="glass-card glass-card-hover p-4 cursor-pointer border-slate-200/40"
                  onClick={() => onStockClick?.(stock.symbol)}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <p className="text-primary-heading w-20">{stock.symbol}</p>
                        <p className="text-sm text-secondary-body truncate flex-1">{stock.name}</p>
                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                          {stock.sector}
                        </Badge>
                      </div>
                    </div>

                    {stock.loading ? (
                      <div className="flex items-center gap-4">
                        <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse"></div>
                        <div className="h-4 w-16 bg-slate-100 dark:bg-slate-800 rounded animate-pulse"></div>
                      </div>
                    ) : stock.price ? (
                      <div className="flex items-center gap-6">
                        <p className="text-primary-heading w-32 text-right">{formatIDR(stock.price)}</p>
                        <div className={`flex items-center gap-1 w-24 justify-end ${
                          (stock.changePercent || 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {(stock.changePercent || 0) >= 0 ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                          <span>
                            {stock.changePercent && stock.changePercent >= 0 ? '+' : ''}
                            {stock.changePercent?.toFixed(2)}%
                          </span>
                        </div>
                        <p className="text-xs text-muted-body w-32 text-right">
                          Vol: {stock.volume?.toLocaleString('id-ID')}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-body">Data tidak tersedia</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {filteredStocks.length === 0 && (
          <div className="text-center py-12">
            <Filter className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-secondary-body">Tidak ada saham yang sesuai dengan filter</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedSector('All');
              }}
              className="mt-4"
            >
              Reset Filter
            </Button>
          </div>
        )}

        {/* Pagination */}
        {filteredStocks.length > 0 && totalPages > 1 && (
          <div className="flex items-center justify-between pt-6 border-t border-slate-200/60 dark:border-slate-700/60">
            <div className="text-sm text-secondary-body">
              Menampilkan {startIndex + 1}-{Math.min(endIndex, filteredStocks.length)} dari {filteredStocks.length} saham
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-9 h-9 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="gap-1"
              >
                Berikutnya
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
