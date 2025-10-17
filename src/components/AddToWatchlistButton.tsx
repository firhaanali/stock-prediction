import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from '../utils/watchlistService';
import { Button } from './ui/button';
import { toast } from 'sonner@2.0.3';

interface AddToWatchlistButtonProps {
  stockCode: string;
  stockName: string;
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showLabel?: boolean;
  className?: string;
}

export function AddToWatchlistButton({
  stockCode,
  stockName,
  variant = 'ghost',
  size = 'sm',
  showLabel = false,
  className = ''
}: AddToWatchlistButtonProps) {
  const [isInList, setIsInList] = useState(false);

  useEffect(() => {
    setIsInList(isInWatchlist(stockCode));

    // Listen for watchlist updates
    const handleUpdate = () => {
      setIsInList(isInWatchlist(stockCode));
    };
    
    window.addEventListener('watchlist-updated', handleUpdate);
    return () => window.removeEventListener('watchlist-updated', handleUpdate);
  }, [stockCode]);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering parent click handlers
    
    if (isInList) {
      const success = removeFromWatchlist(stockCode);
      if (success) {
        toast.success(`${stockCode} dihapus dari watchlist`);
      }
    } else {
      const success = addToWatchlist({
        code: stockCode,
        name: stockName,
        addedAt: new Date().toISOString()
      });
      
      if (success) {
        toast.success(`${stockCode} ditambahkan ke watchlist`);
      } else {
        toast.error('Saham sudah ada di watchlist');
      }
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleToggle}
      className={`transition-all ${className}`}
      title={isInList ? 'Hapus dari watchlist' : 'Tambah ke watchlist'}
    >
      <Heart 
        className={`w-4 h-4 transition-all ${
          isInList 
            ? 'fill-rose-500 text-rose-500' 
            : 'text-muted-foreground hover:text-rose-500'
        } ${showLabel ? 'mr-2' : ''}`}
      />
      {showLabel && (
        <span className="text-sm">
          {isInList ? 'Di Watchlist' : 'Tambah ke Watchlist'}
        </span>
      )}
    </Button>
  );
}
