import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Activity, DollarSign, X, AlertCircle } from 'lucide-react';
import { Card } from './ui/card';
import { getMarketOverview } from '../utils/backendService';
import { AdaptiveRefreshManager } from '../utils/adaptiveRefresh';

interface MarketStats {
  ihsg: number;
  ihsgChange: number;
  volume: number;
  gainers: number;
  losers: number;
}

export function StockStats() {
  const [stats, setStats] = useState<MarketStats>({
    ihsg: 7245.32,
    ihsgChange: 0.45,
    volume: 12.5,
    gainers: 245,
    losers: 178,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [corsError, setCorsError] = useState(false);

  useEffect(() => {
    let errorCount = 0; // Track consecutive errors
    const MAX_ERRORS = 3; // Stop after 3 consecutive errors
    
    const updateStats = async (silent: boolean = false) => {
      // ✅ Stop refreshing after too many consecutive errors (avoid spam)
      if (silent && errorCount >= MAX_ERRORS) {
        return; // Skip this refresh cycle
      }
      
      try {
        // Fetch real market overview from backend
        const overview = await getMarketOverview(silent);
        
        setStats({
          ihsg: overview.ihsg,
          ihsgChange: overview.ihsgChange,
          volume: overview.volume,
          gainers: overview.gainers,
          losers: overview.losers,
        });
        setLoading(false);
        setError(false);
        
        // ✅ Reset error count on success
        errorCount = 0;
      } catch (err: any) {
        // ✅ Increment error count
        errorCount++;
        
        // ✅ Check if it's a CORS error
        if (err?.message?.includes('CORS') || err?.name === 'TypeError') {
          setCorsError(true);
        }
        
        // ✅ Completely silent - no console spam at all
        // Errors are expected during rate limiting, throttler will retry automatically
        
        // Keep default values if backend is not available
        setError(true);
        setLoading(false);
      }
    };

    updateStats(); // Initial load (with logging)
    
    // ✅ Adaptive refresh with longer intervals to reduce API pressure
    const refreshManager = new AdaptiveRefreshManager({
      onRefresh: () => updateStats(true), // ✅ Silent mode during auto-refresh
      marketOpenInterval: 60000,    // 60 detik saat market buka (reduced to avoid rate limit)
      marketClosedInterval: 300000, // 5 menit saat market tutup
      inactiveTabInterval: 600000,  // 10 menit saat tab tidak aktif
    });
    
    // ✅ Reset error count on user interaction (resume refreshing)
    const handleInteraction = () => {
      if (errorCount >= MAX_ERRORS) {
        errorCount = 0; // Reset and resume
        updateStats(true); // Try refresh immediately
      }
    };
    
    window.addEventListener('click', handleInteraction);
    window.addEventListener('keydown', handleInteraction);
    
    return () => {
      refreshManager.stop();
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, []);

  // ✅ Don't render if user dismissed the component
  if (!isVisible) {
    return null;
  }

  // ✅ Show CORS error banner if detected
  if (corsError) {
    return (
      <Card className="glass-card p-6 border-rose-200/40 dark:border-rose-900/40 bg-rose-50/50 dark:bg-rose-950/20">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <div className="w-10 h-10 bg-rose-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-rose-900 dark:text-rose-100 mb-1">
                Backend Connection Error (CORS)
              </h3>
              <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed mb-3">
                Unable to connect to backend API. Please ensure the Flask backend is running on port 5001 and restart it.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setCorsError(false);
                    setError(false);
                    window.location.reload();
                  }}
                  className="px-3 py-1.5 text-xs bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors"
                >
                  Retry Connection
                </button>
                <button
                  onClick={() => setIsVisible(false)}
                  className="px-3 py-1.5 text-xs bg-rose-100 dark:bg-rose-900/30 hover:bg-rose-200 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 rounded-lg transition-colors"
                >
                  Hide This Section
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsVisible(false)}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card glass-card-hover p-5 relative overflow-hidden group border-indigo-200/40 dark:border-indigo-900/40">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-secondary-body mb-1.5 uppercase tracking-wider">IHSG Index</p>
              <p className="text-primary-heading tracking-tight">
                {loading ? '...' : stats.ihsg.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30 group-hover:shadow-xl group-hover:shadow-indigo-500/40 transition-shadow">
              <Activity className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className={`flex items-center gap-1.5 text-sm ${stats.ihsgChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {stats.ihsgChange >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>{loading ? '...' : `${stats.ihsgChange >= 0 ? '+' : ''}${stats.ihsgChange.toFixed(2)}%`}</span>
          </div>
        </div>
      </Card>

      <Card className="glass-card glass-card-hover p-5 relative overflow-hidden group border-purple-200/40 dark:border-purple-900/40">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-secondary-body mb-1.5 uppercase tracking-wider">Volume</p>
              <p className="text-primary-heading tracking-tight">{loading ? '...' : `${stats.volume.toFixed(1)}B`}</p>
            </div>
            <div className="w-11 h-11 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/30 group-hover:shadow-xl group-hover:shadow-purple-500/40 transition-shadow">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-secondary-body">Trading volume</p>
        </div>
      </Card>

      <Card className="glass-card glass-card-hover p-5 relative overflow-hidden group border-emerald-200/40 dark:border-emerald-900/40">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-secondary-body mb-1.5 uppercase tracking-wider">Gainers</p>
              <p className="text-emerald-600 dark:text-emerald-400 tracking-tight">{loading ? '...' : stats.gainers}</p>
            </div>
            <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30 group-hover:shadow-xl group-hover:shadow-emerald-500/40 transition-shadow">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-secondary-body">Stocks rising</p>
        </div>
      </Card>

      <Card className="glass-card glass-card-hover p-5 relative overflow-hidden group border-rose-200/40 dark:border-rose-900/40">
        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 via-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs text-secondary-body mb-1.5 uppercase tracking-wider">Losers</p>
              <p className="text-rose-600 dark:text-rose-400 tracking-tight">{loading ? '...' : stats.losers}</p>
            </div>
            <div className="w-11 h-11 bg-gradient-to-br from-rose-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-rose-500/30 group-hover:shadow-xl group-hover:shadow-rose-500/40 transition-shadow">
              <TrendingDown className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-xs text-secondary-body">Stocks falling</p>
        </div>
      </Card>
    </div>
    </>
  );
}
