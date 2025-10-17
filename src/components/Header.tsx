import { useState, useEffect } from 'react';
import { Activity, LayoutDashboard, List, Heart, Moon, Sun, SlidersHorizontal, Bell, Calendar, BarChart3 } from 'lucide-react';
import { MarketStatus } from './MarketStatus';
import { getWatchlistStats } from '../utils/watchlistService';
import { toggleTheme, isDarkMode } from '../utils/themeService';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { RefreshStatusIndicator } from './RefreshStatusIndicator';

type PageType = 'dashboard' | 'stocks' | 'watchlist' | 'screener' | 'alerts' | 'calendar' | 'performance';

interface HeaderProps {
  currentPage: PageType;
  onPageChange: (page: PageType) => void;
}

export function Header({ currentPage, onPageChange }: HeaderProps) {
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Load initial watchlist count
    updateWatchlistCount();
    
    // Listen for watchlist updates
    const handleUpdate = () => updateWatchlistCount();
    window.addEventListener('watchlist-updated', handleUpdate);
    
    // Listen for theme changes
    const handleThemeChange = () => setDarkMode(isDarkMode());
    window.addEventListener('theme-changed', handleThemeChange);
    
    // Set initial dark mode state
    setDarkMode(isDarkMode());
    
    return () => {
      window.removeEventListener('watchlist-updated', handleUpdate);
      window.removeEventListener('theme-changed', handleThemeChange);
    };
  }, []);

  const updateWatchlistCount = () => {
    const stats = getWatchlistStats();
    setWatchlistCount(stats.total);
  };

  const handleThemeToggle = () => {
    toggleTheme();
    setDarkMode(isDarkMode());
  };

  return (
    <header className="glass-card sticky top-0 z-50 border-b border-white/60 dark:border-slate-700/60">
      <div className="max-w-[1400px] mx-auto px-6 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="relative group cursor-pointer" onClick={() => onPageChange('dashboard')}>
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl blur-lg opacity-60 group-hover:opacity-80 transition-opacity pointer-events-none" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-xl">
                  <Activity className="w-6 h-6 text-white" strokeWidth={2.5} />
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center shadow-lg">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl text-slate-900 dark:text-slate-100 flex items-center gap-2 tracking-tight cursor-pointer" onClick={() => onPageChange('dashboard')}>
                  StockVision
                  <span className="text-lg bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">AI</span>
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 tracking-wide">Bursa Efek Indonesia • 330+ Stocks</p>
              </div>
            </div>
            
            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-2 ml-4">
              <button
                onClick={() => onPageChange('dashboard')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  currentPage === 'dashboard'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="text-sm">Dashboard</span>
              </button>
              <button
                onClick={() => onPageChange('stocks')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  currentPage === 'stocks'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <List className="w-4 h-4" />
                <span className="text-sm">Daftar Saham</span>
              </button>
              <button
                onClick={() => onPageChange('screener')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  currentPage === 'screener'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="text-sm">Screener</span>
              </button>
              <button
                onClick={() => onPageChange('alerts')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  currentPage === 'alerts'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <Bell className="w-4 h-4" />
                <span className="text-sm">Alerts</span>
              </button>
              <button
                onClick={() => onPageChange('calendar')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  currentPage === 'calendar'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span className="text-sm">Calendar</span>
              </button>
              <button
                onClick={() => onPageChange('performance')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  currentPage === 'performance'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span className="text-sm">Performance</span>
              </button>
              <button
                onClick={() => onPageChange('watchlist')}
                className={`relative flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  currentPage === 'watchlist'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
                }`}
              >
                <Heart className={`w-4 h-4 ${currentPage === 'watchlist' ? 'fill-white' : ''}`} />
                {watchlistCount > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs px-1.5 py-0 h-5">
                    {watchlistCount}
                  </Badge>
                )}
              </button>
            </nav>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden lg:block">
              <MarketStatus />
            </div>
            
            <div className="hidden sm:block">
              <RefreshStatusIndicator showFullStatus={false} />
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={handleThemeToggle}
              className="rounded-lg"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-yellow-500" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </Button>
            
            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 rounded-xl border border-slate-200/60 dark:border-slate-600/60 shadow-sm">
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900 dark:to-purple-900 rounded-full flex items-center justify-center border border-indigo-200/60 dark:border-indigo-700/60">
                <span className="text-xs bg-gradient-to-br from-indigo-600 to-purple-600 bg-clip-text text-transparent">IDX</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Mobile Navigation */}
        <div className="md:hidden mt-4 flex items-center gap-2">
          <button
            onClick={() => onPageChange('dashboard')}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-all ${
              currentPage === 'dashboard'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span className="text-xs">Dashboard</span>
          </button>
          <button
            onClick={() => onPageChange('stocks')}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-all ${
              currentPage === 'stocks'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
            }`}
          >
            <List className="w-4 h-4" />
            <span className="text-xs">Saham</span>
          </button>
          <button
            onClick={() => onPageChange('watchlist')}
            className={`relative flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-all ${
              currentPage === 'watchlist'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/30'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
            }`}
          >
            <Heart className={`w-4 h-4 ${currentPage === 'watchlist' ? 'fill-white' : ''}`} />
            <span className="text-xs">Watchlist</span>
            {watchlistCount > 0 && (
              <Badge variant="secondary" className="absolute -top-1 -right-1 text-xs px-1.5 py-0 min-w-5 h-5 flex items-center justify-center">
                {watchlistCount}
              </Badge>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
