import { useState, useEffect } from 'react';
import { Filter, TrendingUp, TrendingDown, Save, Trash2, Search, SlidersHorizontal } from 'lucide-react';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { INDONESIAN_STOCKS, getAllSectors, formatIDR } from '../utils/stockService';
import { getStockQuote } from '../utils/backendService';
import { toast } from 'sonner@2.0.3';

interface ScreenerStock {
  symbol: string;
  name: string;
  sector: string;
  price?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  marketCap?: number;
  loading: boolean;
}

interface ScreenerCriteria {
  priceMin: number;
  priceMax: number;
  changeMin: number;
  changeMax: number;
  volumeMin: number;
  sector: string;
  sortBy: 'symbol' | 'price' | 'change' | 'volume';
  sortOrder: 'asc' | 'desc';
}

interface SavedPreset {
  id: string;
  name: string;
  criteria: ScreenerCriteria;
  createdAt: string;
}

const PRESET_STORAGE_KEY = 'stockvision_screener_presets';

export function StockScreenerPage({ onStockClick }: { onStockClick?: (stockCode: string) => void }) {
  const [stocks, setStocks] = useState<ScreenerStock[]>(
    INDONESIAN_STOCKS.slice(0, 50).map(s => ({ ...s, loading: true }))
  );
  const [filteredStocks, setFilteredStocks] = useState<ScreenerStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  const [presetName, setPresetName] = useState('');
  
  const [criteria, setCriteria] = useState<ScreenerCriteria>({
    priceMin: 0,
    priceMax: 50000,
    changeMin: -20,
    changeMax: 20,
    volumeMin: 0,
    sector: 'all',
    sortBy: 'changePercent',
    sortOrder: 'desc'
  });

  const sectors = ['all', ...getAllSectors()];

  // Load saved presets
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PRESET_STORAGE_KEY);
      if (stored) {
        setSavedPresets(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load presets:', error);
    }
  }, []);

  // Fetch stock data
  useEffect(() => {
    const fetchStocks = async () => {
      setLoading(true);
      const updated: ScreenerStock[] = [];

      // Fetch in batches of 25
      for (let i = 0; i < stocks.length; i += 25) {
        const batch = stocks.slice(i, i + 25);
        
        const promises = batch.map(async (stock) => {
          try {
            const quote = await getStockQuote(stock.symbol);
            return {
              ...stock,
              price: quote.price,
              change: quote.change,
              changePercent: quote.changePercent,
              volume: quote.volume,
              marketCap: quote.price * 1000000000, // Mock market cap
              loading: false
            };
          } catch {
            return { ...stock, loading: false };
          }
        });

        const results = await Promise.all(promises);
        updated.push(...results);
        
        // Update incrementally
        setStocks([...updated, ...stocks.slice(updated.length).map(s => ({ ...s, loading: true }))]);
      }

      setStocks(updated);
      setLoading(false);
    };

    fetchStocks();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = stocks.filter(s => !s.loading);

    // Price range
    filtered = filtered.filter(s => {
      if (!s.price) return false;
      return s.price >= criteria.priceMin && s.price <= criteria.priceMax;
    });

    // Change range
    filtered = filtered.filter(s => {
      if (s.changePercent === undefined) return false;
      return s.changePercent >= criteria.changeMin && s.changePercent <= criteria.changeMax;
    });

    // Volume
    filtered = filtered.filter(s => {
      if (!s.volume) return false;
      return s.volume >= criteria.volumeMin;
    });

    // Sector
    if (criteria.sector !== 'all') {
      filtered = filtered.filter(s => s.sector === criteria.sector);
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      
      if (criteria.sortBy === 'symbol') {
        comparison = a.symbol.localeCompare(b.symbol);
      } else if (criteria.sortBy === 'price') {
        comparison = (a.price || 0) - (b.price || 0);
      } else if (criteria.sortBy === 'change') {
        comparison = (a.changePercent || 0) - (b.changePercent || 0);
      } else if (criteria.sortBy === 'volume') {
        comparison = (a.volume || 0) - (b.volume || 0);
      }

      return criteria.sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredStocks(filtered);
  }, [stocks, criteria]);

  const savePreset = () => {
    if (!presetName.trim()) {
      toast.error('Masukkan nama preset');
      return;
    }

    const preset: SavedPreset = {
      id: `preset_${Date.now()}`,
      name: presetName,
      criteria: { ...criteria },
      createdAt: new Date().toISOString()
    };

    const updated = [...savedPresets, preset];
    setSavedPresets(updated);
    localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
    setPresetName('');
    toast.success(`Preset "${presetName}" disimpan`);
  };

  const loadPreset = (preset: SavedPreset) => {
    setCriteria(preset.criteria);
    toast.success(`Preset "${preset.name}" dimuat`);
  };

  const deletePreset = (presetId: string) => {
    const updated = savedPresets.filter(p => p.id !== presetId);
    setSavedPresets(updated);
    localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(updated));
    toast.success('Preset dihapus');
  };

  const resetFilters = () => {
    setCriteria({
      priceMin: 0,
      priceMax: 50000,
      changeMin: -20,
      changeMax: 20,
      volumeMin: 0,
      sector: 'all',
      sortBy: 'changePercent',
      sortOrder: 'desc'
    });
    toast.info('Filter direset');
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* Header */}
        <Card className="glass-card p-6 mb-6 border-slate-200/40 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl blur-md opacity-60" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <SlidersHorizontal className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-primary-heading text-2xl">Advanced Stock Screener</h1>
                <p className="text-secondary-body text-sm mt-1">
                  Filter saham dengan kriteria advanced • {filteredStocks.length} hasil
                </p>
              </div>
            </div>
            <Button onClick={() => setShowFilters(!showFilters)} variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              {showFilters ? 'Sembunyikan' : 'Tampilkan'} Filter
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Filters Panel */}
          {showFilters && (
            <div className="lg:col-span-1 space-y-4">
              <Card className="glass-card p-5 border-slate-200/40">
                <h3 className="text-primary-heading mb-4 flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Filter Criteria
                </h3>

                {/* Price Range */}
                <div className="space-y-3 mb-5">
                  <label className="text-sm text-primary-body">Harga (Rp)</label>
                  <div className="space-y-2">
                    <Slider
                      value={[criteria.priceMin]}
                      onValueChange={([val]) => setCriteria({ ...criteria, priceMin: val })}
                      max={50000}
                      step={100}
                      className="mb-2"
                    />
                    <div className="flex items-center gap-2 text-xs text-secondary-body">
                      <Input
                        type="number"
                        value={criteria.priceMin}
                        onChange={(e) => setCriteria({ ...criteria, priceMin: Number(e.target.value) })}
                        className="h-8 text-xs"
                      />
                      <span>-</span>
                      <Input
                        type="number"
                        value={criteria.priceMax}
                        onChange={(e) => setCriteria({ ...criteria, priceMax: Number(e.target.value) })}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Change Range */}
                <div className="space-y-3 mb-5">
                  <label className="text-sm text-primary-body">Perubahan (%)</label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Input
                        type="number"
                        value={criteria.changeMin}
                        onChange={(e) => setCriteria({ ...criteria, changeMin: Number(e.target.value) })}
                        className="h-8 text-xs"
                        step="0.1"
                      />
                      <span className="text-secondary-body">-</span>
                      <Input
                        type="number"
                        value={criteria.changeMax}
                        onChange={(e) => setCriteria({ ...criteria, changeMax: Number(e.target.value) })}
                        className="h-8 text-xs"
                        step="0.1"
                      />
                    </div>
                  </div>
                </div>

                {/* Volume */}
                <div className="space-y-3 mb-5">
                  <label className="text-sm text-primary-body">Volume Minimal</label>
                  <Input
                    type="number"
                    value={criteria.volumeMin}
                    onChange={(e) => setCriteria({ ...criteria, volumeMin: Number(e.target.value) })}
                    className="h-9"
                    step="1000000"
                  />
                </div>

                {/* Sector */}
                <div className="space-y-3 mb-5">
                  <label className="text-sm text-primary-body">Sektor</label>
                  <Select value={criteria.sector} onValueChange={(val) => setCriteria({ ...criteria, sector: val })}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Sektor</SelectItem>
                      {sectors.filter(s => s !== 'all').map(sector => (
                        <SelectItem key={sector} value={sector}>{sector}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Sort */}
                <div className="space-y-3 mb-5">
                  <label className="text-sm text-primary-body">Urutkan Berdasarkan</label>
                  <Select value={criteria.sortBy} onValueChange={(val: any) => setCriteria({ ...criteria, sortBy: val })}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="symbol">Symbol</SelectItem>
                      <SelectItem value="price">Harga</SelectItem>
                      <SelectItem value="change">Perubahan</SelectItem>
                      <SelectItem value="volume">Volume</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={criteria.sortOrder === 'asc' ? 'default' : 'outline'}
                      onClick={() => setCriteria({ ...criteria, sortOrder: 'asc' })}
                      className="flex-1"
                    >
                      Ascending
                    </Button>
                    <Button
                      size="sm"
                      variant={criteria.sortOrder === 'desc' ? 'default' : 'outline'}
                      onClick={() => setCriteria({ ...criteria, sortOrder: 'desc' })}
                      className="flex-1"
                    >
                      Descending
                    </Button>
                  </div>
                </div>

                <Button onClick={resetFilters} variant="outline" className="w-full" size="sm">
                  Reset Filter
                </Button>
              </Card>

              {/* Save/Load Preset */}
              <Card className="glass-card p-5 border-slate-200/40">
                <h3 className="text-primary-heading mb-4 flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Preset
                </h3>

                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nama preset..."
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      className="h-9"
                    />
                    <Button onClick={savePreset} size="sm">
                      <Save className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {savedPresets.map(preset => (
                      <div key={preset.id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                        <button
                          onClick={() => loadPreset(preset)}
                          className="flex-1 text-left text-sm text-primary-body hover:text-primary transition-colors"
                        >
                          {preset.name}
                        </button>
                        <Button
                          onClick={() => deletePreset(preset.id)}
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                        >
                          <Trash2 className="w-3 h-3 text-rose-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Results */}
          <div className={showFilters ? 'lg:col-span-3' : 'lg:col-span-4'}>
            <Card className="glass-card p-5 border-slate-200/40">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-primary-heading">Hasil Screening ({filteredStocks.length})</h3>
                {loading && <Badge variant="secondary">Loading...</Badge>}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="text-left p-3 text-sm text-secondary-body">Symbol</th>
                      <th className="text-left p-3 text-sm text-secondary-body">Nama</th>
                      <th className="text-left p-3 text-sm text-secondary-body">Sektor</th>
                      <th className="text-right p-3 text-sm text-secondary-body">Harga</th>
                      <th className="text-right p-3 text-sm text-secondary-body">Perubahan</th>
                      <th className="text-right p-3 text-sm text-secondary-body">Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStocks.map(stock => {
                      const isPositive = (stock.changePercent || 0) >= 0;
                      return (
                        <tr
                          key={stock.symbol}
                          onClick={() => onStockClick?.(stock.symbol)}
                          className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                        >
                          <td className="p-3 text-primary-body">{stock.symbol}</td>
                          <td className="p-3 text-sm text-secondary-body">{stock.name}</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-xs">{stock.sector}</Badge>
                          </td>
                          <td className="p-3 text-right text-primary-body">
                            {stock.price ? formatIDR(stock.price) : '-'}
                          </td>
                          <td className="p-3 text-right">
                            <div className={`flex items-center justify-end gap-1 ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                              <span className="text-sm">
                                {stock.changePercent !== undefined ? `${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%` : '-'}
                              </span>
                            </div>
                          </td>
                          <td className="p-3 text-right text-sm text-secondary-body">
                            {stock.volume ? (stock.volume / 1000000).toFixed(1) + 'M' : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredStocks.length === 0 && !loading && (
                  <div className="text-center py-12 text-secondary-body">
                    <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Tidak ada saham yang memenuhi kriteria</p>
                    <Button onClick={resetFilters} variant="link" className="mt-2">
                      Reset Filter
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
