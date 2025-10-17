import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { IntradayPredictionCard } from './components/IntradayPredictionCard';
import { ChartAnalysisCard } from './components/ChartAnalysisCard';
import { PopularStocks } from './components/PopularStocks';
import { StockStats } from './components/StockStats';
import { StockListPage } from './components/StockListPage';
import { StockDetailPage } from './components/StockDetailPage';
import { WatchlistPage } from './components/WatchlistPage';
import { StockScreenerPage } from './components/StockScreenerPage';
import { PriceAlertsPage } from './components/PriceAlertsPage';
import { EconomicCalendarPage } from './components/EconomicCalendarPage';
import { BacktestingDashboard } from './components/BacktestingDashboard';
import { ApiStatusIndicator } from './components/ApiStatusIndicator';
import { initializeTheme } from './utils/themeService';
import { initializeExternalFactors } from './utils/backendService';
import { initializeBackendConnection } from './utils/backendConnectionService';
import { Toaster } from './components/ui/sonner';

type PageType = 'dashboard' | 'stocks' | 'stock-detail' | 'watchlist' | 'screener' | 'alerts' | 'calendar' | 'performance';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard');
  const [selectedStock, setSelectedStock] = useState<string>('');

  // Initialize theme, external factors, and backend connection on mount
  useEffect(() => {
    initializeTheme();
    
    // Check backend connection (Python ML server)
    initializeBackendConnection().catch(err => {
      console.warn('Backend connection check failed:', err);
    });
    
    // Initialize external factors for prediction enhancement (non-blocking)
    initializeExternalFactors().catch(err => {
      console.warn('External factors initialization failed (will use defaults):', err);
    });
    
    // Refresh external factors every 5 minutes (silent failures)
    const interval = setInterval(() => {
      initializeExternalFactors().catch(err => {
        console.warn('External factors refresh failed:', err);
      });
    }, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-background">
      {/* Animated gradient background */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-indigo-50/40 to-purple-50/30 dark:from-slate-950 dark:via-indigo-950/40 dark:to-purple-950/30 animate-gradient pointer-events-none" />
      
      {/* Floating orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-indigo-400/20 dark:bg-indigo-500/10 rounded-full blur-3xl animate-float" />
        <div className="absolute top-40 right-20 w-96 h-96 bg-purple-400/20 dark:bg-purple-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-20 left-1/3 w-80 h-80 bg-emerald-400/20 dark:bg-emerald-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }} />
        <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-pink-400/15 dark:bg-pink-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
      </div>
      
      {/* Grid pattern overlay */}
      <div className="fixed inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM0ZjQ2ZTUiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItaDJ2LTJoLTJ6bTAgNGgtMnYyaDJ2LTJ6bTQtNHYyaDJ2LTJoLTJ6bTAtNGgydi0yaC0ydjJ6bS00LTRoLTJ2Mmgydi0yem0wLTRoMnYtMmgtMnYyem00IDR2LTJoLTJ2Mmgyem00IDR2LTJoLTJ2Mmgyem0wIDR2Mmgydi0yaC0yem0wIDRoMnYtMmgtMnYyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-60 dark:opacity-20 pointer-events-none" />
      
      {/* Mesh gradient overlay */}
      <div className="fixed inset-0 opacity-30 dark:opacity-15 pointer-events-none" style={{
        backgroundImage: `radial-gradient(at 27% 37%, hsla(215, 98%, 61%, 0.15) 0px, transparent 50%),
                          radial-gradient(at 97% 21%, hsla(125, 98%, 72%, 0.15) 0px, transparent 50%),
                          radial-gradient(at 52% 99%, hsla(354, 98%, 61%, 0.15) 0px, transparent 50%),
                          radial-gradient(at 10% 29%, hsla(256, 96%, 67%, 0.15) 0px, transparent 50%),
                          radial-gradient(at 97% 96%, hsla(38, 60%, 74%, 0.15) 0px, transparent 50%),
                          radial-gradient(at 33% 50%, hsla(222, 67%, 73%, 0.15) 0px, transparent 50%),
                          radial-gradient(at 79% 53%, hsla(343, 68%, 79%, 0.15) 0px, transparent 50%)`
      }} />
      
      <div className="relative z-10">
        <Header 
          currentPage={currentPage === 'stock-detail' ? 'dashboard' : currentPage} 
          onPageChange={(page) => {
            setCurrentPage(page);
            if (page !== 'stock-detail') setSelectedStock('');
          }} 
        />
        
        <main>
          {currentPage === 'dashboard' ? (
            <div className="max-w-[1400px] mx-auto px-6 py-8 space-y-8">
              <StockStats />
              
              <PopularStocks 
                onStockClick={(stockCode) => {
                  setSelectedStock(stockCode);
                  setCurrentPage('stock-detail');
                }}
              />
              
              <IntradayPredictionCard />
              
              <ChartAnalysisCard />
            </div>
          ) : currentPage === 'stocks' ? (
            <StockListPage 
              onStockClick={(stockCode) => {
                setSelectedStock(stockCode);
                setCurrentPage('stock-detail');
              }}
            />
          ) : currentPage === 'watchlist' ? (
            <WatchlistPage 
              onStockClick={(stockCode) => {
                setSelectedStock(stockCode);
                setCurrentPage('stock-detail');
              }}
            />
          ) : currentPage === 'screener' ? (
            <StockScreenerPage 
              onStockClick={(stockCode) => {
                setSelectedStock(stockCode);
                setCurrentPage('stock-detail');
              }}
            />
          ) : currentPage === 'alerts' ? (
            <PriceAlertsPage 
              onStockClick={(stockCode) => {
                setSelectedStock(stockCode);
                setCurrentPage('stock-detail');
              }}
            />
          ) : currentPage === 'calendar' ? (
            <EconomicCalendarPage 
              onStockClick={(stockCode) => {
                setSelectedStock(stockCode);
                setCurrentPage('stock-detail');
              }}
            />
          ) : currentPage === 'performance' ? (
            <div className="max-w-[1400px] mx-auto px-6 py-8">
              <div className="mb-6">
                <h1 className="text-slate-900 dark:text-slate-100 mb-2">Model Performance & Backtesting</h1>
                <p className="text-slate-600 dark:text-slate-400">
                  Track prediction accuracy and validate model performance with historical data
                </p>
              </div>
              <BacktestingDashboard />
            </div>
          ) : currentPage === 'stock-detail' ? (
            <StockDetailPage 
              stockCode={selectedStock}
              onBack={() => setCurrentPage('dashboard')}
            />
          ) : null}
        </main>
      </div>
      
      {/* API Status Indicator (Development Helper) */}
      <ApiStatusIndicator />
      
      <Toaster richColors closeButton position="top-right" />
    </div>
  );
}
