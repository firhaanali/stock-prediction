import { useState, useEffect } from 'react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Activity, RefreshCw, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { 
  testRapidApiConnection, 
  fetchRealTimeNews 
} from '../utils/rapidApiService';
import { 
  isBackendConnected, 
  checkBackendHealth, 
  getBackendUrl 
} from '../utils/backendConnectionService';

export function ApiStatusIndicator() {
  const [newsApiStatus, setNewsApiStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [testing, setTesting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sampleNews, setSampleNews] = useState<any[]>([]);

  // Disabled auto-check to save API credits
  // User can manually check by clicking refresh button
  useEffect(() => {
    // checkApis(); // DISABLED: Auto-check consumes API credits
    
    // Set initial status based on previous state
    setNewsApiStatus('checking');
    setBackendStatus('checking');
    
    // Auto-check backend only (free)
    checkBackendHealth().then(connected => {
      setBackendStatus(connected ? 'connected' : 'error');
    }).catch(() => {
      setBackendStatus('error');
    });
  }, []);

  const checkApis = async () => {
    setTesting(true);
    
    // Check News API
    try {
      const newsTest = await testRapidApiConnection();
      setNewsApiStatus(newsTest.newsApi ? 'connected' : 'error');
    } catch (err) {
      console.error('News API test error:', err);
      setNewsApiStatus('error');
    }

    // Check Backend
    try {
      const backendConnected = await checkBackendHealth();
      setBackendStatus(backendConnected ? 'connected' : 'error');
    } catch (err) {
      console.error('Backend test error:', err);
      setBackendStatus('error');
    }

    setTesting(false);
  };

  const testFetchNews = async () => {
    setTesting(true);
    try {
      const news = await fetchRealTimeNews('BBCA.JK', 3);
      setSampleNews(news);
      console.log('Sample news:', news);
    } catch (error) {
      console.error('Failed to fetch sample news:', error);
    }
    setTesting(false);
  };

  const getStatusIcon = (status: typeof newsApiStatus) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-yellow-500 animate-pulse" />;
    }
  };

  const getStatusBadge = (status: typeof newsApiStatus) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-500">Connected</Badge>;
      case 'error':
        return <Badge variant="destructive">Offline</Badge>;
      default:
        return <Badge variant="secondary">Checking...</Badge>;
    }
  };

  if (!expanded) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setExpanded(true)}
          className="gap-2 shadow-lg"
        >
          <Activity className="w-4 h-4" />
          API Status
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96">
      <Card className="glass-card p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">API Status</h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={checkApis}
              disabled={testing}
              className="gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${testing ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(false)}
            >
              ✕
            </Button>
          </div>
        </div>

        {/* News API Status */}
        <div className="mb-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {getStatusIcon(newsApiStatus)}
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                RapidAPI News
              </span>
            </div>
            {getStatusBadge(newsApiStatus)}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Real-time News Data API
          </p>
        </div>

        {/* Backend Status */}
        <div className="mb-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {getStatusIcon(backendStatus)}
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Python Backend
              </span>
            </div>
            {getStatusBadge(backendStatus)}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {getBackendUrl()}
          </p>
        </div>

        {/* Test News Fetch */}
        {newsApiStatus === 'connected' && (
          <div className="space-y-2">
            <Button
              variant="outline"
              size="sm"
              onClick={testFetchNews}
              disabled={testing}
              className="w-full"
            >
              Test Fetch News (BBCA)
            </Button>

            {sampleNews.length > 0 && (
              <div className="mt-2 p-2 rounded bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <p className="text-xs font-medium text-green-800 dark:text-green-300 mb-1">
                  ✅ Fetched {sampleNews.length} real articles:
                </p>
                {sampleNews.map((article, i) => (
                  <div key={i} className="text-xs text-green-700 dark:text-green-400 truncate">
                    • {article.title}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Status Summary */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
            {newsApiStatus === 'connected' && backendStatus === 'connected' ? (
              <p className="text-green-600 dark:text-green-400">
                ✅ All systems operational
              </p>
            ) : newsApiStatus === 'connected' ? (
              <p className="text-amber-600 dark:text-amber-400">
                ⚠️ Using real news, algorithmic predictions
              </p>
            ) : newsApiStatus === 'error' ? (
              <>
                <p className="text-amber-600 dark:text-amber-400">
                  ⚠️ Using mock data (API rate limited/offline)
                </p>
                <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-900/20 rounded border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-800 dark:text-amber-300 mb-1">
                    💡 To fix API issues:
                  </p>
                  <ul className="text-xs text-amber-700 dark:text-amber-400 space-y-0.5 pl-3">
                    <li>• Check RapidAPI subscription</li>
                    <li>• Wait for rate limit reset (1-60 min)</li>
                    <li>• Or disable API in .env file</li>
                  </ul>
                </div>
              </>
            ) : (
              <p className="text-slate-600 dark:text-slate-400">
                🔄 Checking API status...
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
