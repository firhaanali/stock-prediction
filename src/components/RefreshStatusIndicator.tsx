import { useState, useEffect } from 'react';
import { Activity, Wifi, WifiOff } from 'lucide-react';
import { Badge } from './ui/badge';
import { isMarketOpen, isTradingDay, getRefreshStatusText } from '../utils/adaptiveRefresh';

interface RefreshStatusIndicatorProps {
  lastRefreshTime?: Date;
  showFullStatus?: boolean;
}

export function RefreshStatusIndicator({ 
  lastRefreshTime, 
  showFullStatus = false 
}: RefreshStatusIndicatorProps) {
  const [statusText, setStatusText] = useState<string>('');
  const [marketOpen, setMarketOpen] = useState(false);
  
  useEffect(() => {
    const updateStatus = () => {
      setStatusText(getRefreshStatusText());
      setMarketOpen(isMarketOpen());
    };
    
    updateStatus();
    
    // Update status every minute
    const interval = setInterval(updateStatus, 60000);
    return () => clearInterval(interval);
  }, []);
  
  if (!showFullStatus) {
    // Compact mode - just indicator dot
    return (
      <div className="flex items-center gap-2">
        <div className={`flex items-center gap-1.5 text-xs ${
          marketOpen 
            ? 'text-emerald-600 dark:text-emerald-400' 
            : 'text-slate-500 dark:text-slate-400'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            marketOpen 
              ? 'bg-emerald-500 animate-pulse' 
              : 'bg-slate-400'
          }`} />
          <span className="hidden sm:inline">
            {marketOpen ? 'Live' : 'Closed'}
          </span>
        </div>
      </div>
    );
  }
  
  // Full mode - detailed status
  return (
    <Badge 
      variant="outline" 
      className={`${
        marketOpen 
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900' 
          : 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/30 dark:text-slate-400 dark:border-slate-800'
      } flex items-center gap-2`}
    >
      {marketOpen ? (
        <>
          <Activity className="w-3 h-3 animate-pulse" />
          <span>Live Updates</span>
        </>
      ) : isTradingDay() ? (
        <>
          <Wifi className="w-3 h-3" />
          <span>Market Closed</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3" />
          <span>Weekend</span>
        </>
      )}
      
      {lastRefreshTime && (
        <span className="text-xs opacity-70">
          • {lastRefreshTime.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </span>
      )}
    </Badge>
  );
}

/**
 * Mini pulsing dot indicator for compact spaces
 */
export function RefreshDotIndicator() {
  const [marketOpen, setMarketOpen] = useState(false);
  
  useEffect(() => {
    const updateStatus = () => {
      setMarketOpen(isMarketOpen());
    };
    
    updateStatus();
    const interval = setInterval(updateStatus, 60000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div 
      className={`w-2 h-2 rounded-full ${
        marketOpen 
          ? 'bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/50' 
          : 'bg-slate-400'
      }`}
      title={marketOpen ? 'Market buka - Live updates' : 'Market tutup'}
    />
  );
}
