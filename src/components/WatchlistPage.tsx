import { useState, useEffect } from 'react';
import { Heart, TrendingUp, TrendingDown, Download, Upload, Trash2, Plus, Search, Filter, SortAsc } from 'lucide-react';
import { getWatchlist, removeFromWatchlist, clearWatchlist, exportWatchlist, importWatchlist, WatchlistStock, getWatchlistStats } from '../utils/watchlistService';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';

interface WatchlistPageProps {
  onStockClick: (stockCode: string) => void;
}

type SortBy = 'name' | 'code' | 'added' | 'change';
type SortOrder = 'asc' | 'desc';

export function WatchlistPage({ onStockClick }: WatchlistPageProps) {
  const [watchlist, setWatchlist] = useState<WatchlistStock[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('added');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [stockPrices, setStockPrices] = useState<Record<string, { price: number; change: number; changePercent: number }>>({});

  // Load watchlist
  useEffect(() => {
    loadWatchlist();

    // Listen for watchlist updates
    const handleUpdate = () => loadWatchlist();
    window.addEventListener('watchlist-updated', handleUpdate);
    
    return () => window.removeEventListener('watchlist-updated', handleUpdate);
  }, []);

  // Fetch prices for watchlist stocks
  useEffect(() => {
    if (watchlist.length === 0) return;

    const fetchPrices = async () => {
      const prices: Record<string, { price: number; change: number; changePercent: number }> = {};
      
      for (const stock of watchlist) {
        try {
          const response = await fetch(`http://localhost:5000/api/stock/${stock.code}`);
          if (response.ok) {
            const data = await response.json();
            prices[stock.code] = {
              price: data.current_price || 0,
              change: data.change || 0,
              changePercent: data.change_percent || 0
            };
          }
        } catch (error) {
          console.error(`Error fetching price for ${stock.code}:`, error);
        }
      }
      
      setStockPrices(prices);
    };

    fetchPrices();
    
    // ✅ Adaptive refresh: 5s saat market buka (watchlist = priority stocks), 30s saat tutup
    const refreshManager = new AdaptiveRefreshManager({
      onRefresh: fetchPrices,
      marketOpenInterval: 5000,    // 5 detik saat market buka (watchlist stocks penting!)
      marketClosedInterval: 30000, // 30 detik saat market tutup
      inactiveTabInterval: 60000,  // 60 detik saat tab tidak aktif
    });
    
    return () => refreshManager.stop();
  }, [watchlist]);

  const loadWatchlist = () => {
    setWatchlist(getWatchlist());
  };

  const handleRemove = (stockCode: string) => {
    removeFromWatchlist(stockCode);
  };

  const handleClearAll = () => {
    clearWatchlist();
    setShowClearDialog(false);
  };

  const handleExport = () => {
    const data = exportWatchlist();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stockvision-watchlist-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          if (importWatchlist(content)) {
            loadWatchlist();
          } else {
            alert('Invalid watchlist file format');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  // Filter and sort
  const filteredWatchlist = watchlist
    .filter(stock => 
      stock.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stock.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'code':
          comparison = a.code.localeCompare(b.code);
          break;
        case 'added':
          comparison = new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
          break;
        case 'change':
          const changeA = stockPrices[a.code]?.changePercent || 0;
          const changeB = stockPrices[b.code]?.changePercent || 0;
          comparison = changeA - changeB;
          break;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const stats = getWatchlistStats();

  return (
    <div className="min-h-screen pt-24 pb-12">
      <div className="max-w-[1400px] mx-auto px-6 space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <Heart className="w-8 h-8 text-rose-500 fill-rose-500" />
                <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Watchlist Saya
                </h1>
              </div>
              <p className="text-muted-foreground">
                {stats.total} saham · {stats.withPortfolio} dengan portfolio · {stats.watchOnly} watch only
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={watchlist.length === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleImport}
              >
                <Upload className="w-4 h-4 mr-2" />
                Import
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowClearDialog(true)}
                disabled={watchlist.length === 0}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear All
              </Button>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search stocks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <SortAsc className="w-4 h-4 mr-2" />
                  Sort: {sortBy === 'added' ? 'Recently Added' : sortBy === 'change' ? 'Change %' : sortBy === 'name' ? 'Name' : 'Code'}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSortBy('added')}>Recently Added</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('change')}>Change %</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('name')}>Name</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('code')}>Code</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(order => order === 'asc' ? 'desc' : 'asc')}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </Button>
          </div>
        </div>

        {/* Empty State */}
        {watchlist.length === 0 && (
          <Card className="p-12 text-center glass-card">
            <Heart className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Watchlist Kosong</h3>
            <p className="text-muted-foreground mb-4">
              Tambahkan saham favorit Anda untuk tracking yang lebih mudah
            </p>
            <Button onClick={() => window.history.back()}>
              <Plus className="w-4 h-4 mr-2" />
              Browse Stocks
            </Button>
          </Card>
        )}

        {/* Watchlist Grid */}
        {filteredWatchlist.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredWatchlist.map((stock) => {
              const priceData = stockPrices[stock.code];
              const isPositive = (priceData?.change || 0) >= 0;

              return (
                <Card
                  key={stock.code}
                  className="p-4 glass-card glass-card-hover cursor-pointer group"
                  onClick={() => onStockClick(stock.code)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-lg">{stock.code}</span>
                        <Badge variant="outline" className="text-xs">
                          {new Date(stock.addedAt).toLocaleDateString('id-ID', { 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {stock.name}
                      </p>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemove(stock.code);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                    </Button>
                  </div>

                  {priceData ? (
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="text-2xl font-bold">
                          Rp {priceData.price.toLocaleString('id-ID')}
                        </span>
                      </div>
                      
                      <div className={`flex items-center gap-2 ${
                        isPositive ? 'text-emerald-600' : 'text-rose-600'
                      }`}>
                        {isPositive ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        <span className="font-semibold">
                          {isPositive ? '+' : ''}{priceData.change.toFixed(0)} ({isPositive ? '+' : ''}{priceData.changePercent.toFixed(2)}%)
                        </span>
                      </div>

                      {stock.buyPrice && stock.quantity && (
                        <div className="pt-2 border-t border-border/50 space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Buy Price:</span>
                            <span>Rp {stock.buyPrice.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Quantity:</span>
                            <span>{stock.quantity.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between text-sm font-semibold">
                            <span>P&L:</span>
                            <span className={(priceData.price - stock.buyPrice) * stock.quantity >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                              Rp {((priceData.price - stock.buyPrice) * stock.quantity).toLocaleString('id-ID')}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="h-8 bg-muted/50 rounded animate-pulse" />
                      <div className="h-6 bg-muted/30 rounded animate-pulse w-2/3" />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {/* No Results */}
        {filteredWatchlist.length === 0 && watchlist.length > 0 && (
          <Card className="p-12 text-center glass-card">
            <Search className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Tidak Ada Hasil</h3>
            <p className="text-muted-foreground">
              Coba kata kunci pencarian lain
            </p>
          </Card>
        )}
      </div>

      {/* Clear All Confirmation Dialog */}
      <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Semua Watchlist?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus semua {watchlist.length} saham dari watchlist Anda. 
              Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleClearAll} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Hapus Semua
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
