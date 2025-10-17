import { useState, useEffect, useRef } from 'react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Search, TrendingUp, TrendingDown } from 'lucide-react';
import { searchStocks, getTotalStocksCount, type StockInfo } from '../utils/stockService';

interface StockSelectorProps {
  value?: string;
  selectedStock?: string;
  onChange?: (symbol: string) => void;
  onStockChange?: (symbol: string) => void;
  disabled?: boolean;
  label?: string;
  placeholder?: string;
}

export function StockSelector({ 
  value, 
  selectedStock, 
  onChange, 
  onStockChange, 
  disabled, 
  label = "Kode Saham",
  placeholder = "Cari saham... (contoh: BBCA, Bank)"
}: StockSelectorProps) {
  // Support both value/onChange and selectedStock/onStockChange patterns
  const stockValue = value || selectedStock || '';
  const handleChange = onChange || onStockChange || (() => {});
  
  const [query, setQuery] = useState(stockValue);
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<StockInfo[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const totalStocks = getTotalStocksCount();

  useEffect(() => {
    setQuery(stockValue);
  }, [stockValue]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value.toUpperCase();
    setQuery(newQuery);
    setResults(searchStocks(newQuery, 100)); // Show up to 100 results
    setIsOpen(true);
  };

  const handleSelectStock = (stock: StockInfo) => {
    setQuery(stock.symbol);
    handleChange(stock.symbol);
    setIsOpen(false);
  };

  const handleFocus = () => {
    setResults(searchStocks(query, 100)); // Show up to 100 results
    setIsOpen(true);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <Label htmlFor="stock-selector" className="text-primary-body mb-2 block">
        {label}
      </Label>
      
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          id="stock-selector"
          value={query}
          onChange={handleInputChange}
          onFocus={handleFocus}
          placeholder={placeholder}
          className="bg-gray-50 dark:bg-gray-900 pl-10"
          disabled={disabled}
        />
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-[400px] overflow-y-auto">
          <div className="sticky top-0 bg-indigo-50 dark:bg-indigo-900/30 px-4 py-2 border-b border-indigo-200 dark:border-indigo-800 z-10">
            <p className="text-xs text-indigo-700 dark:text-indigo-400">
              {results.length} saham ditemukan{query ? '' : ` (menampilkan 100 dari ${totalStocks} saham)`}
            </p>
          </div>
          {results.map((stock) => (
            <button
              key={stock.symbol}
              onClick={() => handleSelectStock(stock)}
              className="w-full px-4 py-3 text-left hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors border-b border-gray-100 dark:border-gray-800 last:border-b-0"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-purple-700 dark:text-purple-400">{stock.symbol}</span>
                    <Badge variant="secondary" className="text-xs">
                      {stock.sector}
                    </Badge>
                  </div>
                  <p className="text-sm text-secondary-body">{stock.name}</p>
                </div>
                <TrendingUp className="w-4 h-4 text-green-500 dark:text-green-400" />
              </div>
            </button>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-body mt-1">
        💡 Ketik untuk mencari dari {totalStocks} saham BEI • .JK ditambah otomatis
      </p>
    </div>
  );
}
