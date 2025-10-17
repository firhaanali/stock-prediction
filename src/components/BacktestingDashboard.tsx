import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Activity,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw
} from 'lucide-react';
import { 
  getAllBacktestMetrics, 
  getPerformanceSummary,
  getBacktestMetrics,
  type BacktestMetrics 
} from '../utils/backtestingService';
import { getCurrentPerformance, generatePerformanceReport } from '../utils/modelPerformanceService';

interface BacktestingDashboardProps {
  symbol?: string;
}

export function BacktestingDashboard({ symbol }: BacktestingDashboardProps) {
  const [metrics, setMetrics] = useState<BacktestMetrics | null>(null);
  const [summary, setSummary] = useState(getPerformanceSummary());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [symbol]);

  const loadData = () => {
    if (symbol) {
      const stockMetrics = getBacktestMetrics(symbol);
      setMetrics(stockMetrics);
    }
    setSummary(getPerformanceSummary());
  };

  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => {
      loadData();
      setLoading(false);
    }, 500);
  };

  // If showing specific stock
  if (symbol && metrics) {
    const performance = getCurrentPerformance(symbol);
    const report = generatePerformanceReport(symbol);

    return (
      <Card className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/20">
              <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Model Performance - {symbol}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {metrics.sampleSize} predictions analyzed
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Overall Score */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Overall Accuracy Score
            </span>
            <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {metrics.overallScore.toFixed(1)}%
            </span>
          </div>
          <Progress value={metrics.overallScore} className="h-2" />
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2 mb-1">
              <Target className="w-4 h-4 text-emerald-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Directional</span>
            </div>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {metrics.directionalAccuracy.toFixed(1)}%
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">Avg Error</span>
            </div>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {metrics.averageErrorPercent.toFixed(2)}%
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">BUY Accuracy</span>
            </div>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {metrics.signalAccuracy.buy.toFixed(1)}%
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="w-4 h-4 text-red-500" />
              <span className="text-xs text-slate-600 dark:text-slate-400">SELL Accuracy</span>
            </div>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {metrics.signalAccuracy.sell.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Model Comparison */}
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Individual Model Performance
          </h4>
          <div className="space-y-3">
            {Object.entries(performance.models).map(([key, model]) => (
              <div key={key} className="flex items-center gap-3">
                <div className="w-24 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {model.modelName}
                </div>
                <div className="flex-1">
                  <Progress value={model.accuracy} className="h-2" />
                </div>
                <div className="w-16 text-right">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {model.accuracy.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommendations & Warnings */}
        <div className="space-y-3">
          {report.strengths.length > 0 && (
            <div className="flex gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-emerald-900 dark:text-emerald-100 mb-1">
                  Strengths
                </p>
                <ul className="text-sm text-emerald-700 dark:text-emerald-300 space-y-1">
                  {report.strengths.map((strength, i) => (
                    <li key={i}>• {strength}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {report.warnings.length > 0 && (
            <div className="flex gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-900 dark:text-amber-100 mb-1">
                  Warnings
                </p>
                <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                  {report.warnings.map((warning, i) => (
                    <li key={i}>• {warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="flex gap-3 p-3 rounded-lg bg-indigo-50 dark:bg-indigo-900/20">
            <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-indigo-900 dark:text-indigo-100 mb-1">
                Recommendation
              </p>
              <p className="text-sm text-indigo-700 dark:text-indigo-300">
                {report.recommendation}
              </p>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // Global summary view
  return (
    <Card className="glass-card p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/20">
            <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Backtesting Performance
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Historical prediction accuracy across all stocks
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Global Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Total Stocks</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {summary.totalStocks}
          </p>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Predictions</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {summary.totalPredictions}
          </p>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Avg Accuracy</p>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {summary.averageAccuracy.toFixed(1)}%
          </p>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Status</p>
          <Badge variant={summary.averageAccuracy > 75 ? "default" : "secondary"}>
            {summary.averageAccuracy > 75 ? 'Optimal' : 'Calibrating'}
          </Badge>
        </div>
      </div>

      {/* Top Performers */}
      {summary.bestPerformers.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Best Performing Stocks
          </h4>
          <div className="space-y-2">
            {summary.bestPerformers.map((stock, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/10">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {stock.symbol}
                </span>
                <Badge variant="default" className="bg-emerald-600">
                  {stock.score.toFixed(1)}%
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="flex gap-3 p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20">
        <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
            About Backtesting
          </p>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            Backtesting validates prediction accuracy by comparing forecasts with actual market outcomes. 
            Higher scores indicate more reliable predictions.
          </p>
        </div>
      </div>
    </Card>
  );
}
