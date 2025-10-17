import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Globe, Activity, BarChart3, AlertTriangle, CheckCircle2, Gauge } from 'lucide-react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  getExternalFactorsAnalysis, 
  getImpactColor, 
  getTrendColor, 
  formatLargeNumber,
  type ExternalFactorsAnalysis 
} from '../utils/externalFactorsService';

export function ExternalFactorsCard() {
  const [analysis, setAnalysis] = useState<ExternalFactorsAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalysis();
    
    // Refresh every 5 minutes
    const interval = setInterval(loadAnalysis, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const loadAnalysis = async () => {
    setLoading(true);
    try {
      const data = await getExternalFactorsAnalysis();
      setAnalysis(data);
    } catch (error) {
      console.error('Failed to load external factors:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !analysis) {
    return (
      <Card className="glass-card p-6 border-slate-200/40">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center animate-pulse">
            <Globe className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-primary-heading">External Market Factors</h2>
            <p className="text-sm text-secondary-body">Loading analysis...</p>
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  const getScoreColor = (score: number): string => {
    if (score >= 70) return 'from-emerald-500 to-green-600';
    if (score >= 55) return 'from-blue-500 to-cyan-600';
    if (score >= 45) return 'from-amber-500 to-orange-600';
    return 'from-rose-500 to-red-600';
  };

  const getScoreTextColor = (score: number): string => {
    if (score >= 70) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 55) return 'text-blue-600 dark:text-blue-400';
    if (score >= 45) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const getRegimeBadge = (regime: string) => {
    const variants = {
      'bull': <Badge className="bg-emerald-500">🐂 Bull Market</Badge>,
      'bear': <Badge className="bg-rose-500">🐻 Bear Market</Badge>,
      'sideways': <Badge variant="secondary">↔️ Sideways</Badge>,
      'volatile': <Badge className="bg-amber-500">⚡ Volatile</Badge>
    };
    return variants[regime as keyof typeof variants] || <Badge variant="outline">Unknown</Badge>;
  };

  const getRiskBadge = (risk: string) => {
    const variants = {
      'low': <Badge className="bg-emerald-500">Low Risk</Badge>,
      'medium': <Badge className="bg-blue-500">Medium Risk</Badge>,
      'high': <Badge className="bg-amber-500">High Risk</Badge>,
      'extreme': <Badge className="bg-rose-500">Extreme Risk</Badge>
    };
    return variants[risk as keyof typeof variants] || <Badge variant="outline">Unknown</Badge>;
  };

  return (
    <Card className="glass-card p-6 border-slate-200/40">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl blur-md opacity-60" />
            <div className="relative w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <Globe className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-primary-heading">External Market Factors</h2>
            <p className="text-sm text-secondary-body">Analisis faktor makro & global untuk prediksi akurat</p>
          </div>
        </div>
        <button 
          onClick={loadAnalysis}
          className="text-sm text-primary hover:text-primary-foreground transition-colors px-3 py-1 rounded-lg hover:bg-primary/10"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Overall Score */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getScoreColor(analysis.overallScore)} flex items-center justify-center`}>
              <Gauge className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-secondary-body">Market Health Score</p>
              <p className={`text-2xl ${getScoreTextColor(analysis.overallScore)}`}>
                {analysis.overallScore}/100
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {getRegimeBadge(analysis.marketRegime)}
            {getRiskBadge(analysis.riskLevel)}
          </div>
        </div>
        <Progress value={analysis.overallScore} className="h-2" />
      </div>

      {/* Recommendation */}
      <div className="mb-6 p-4 rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-800">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm text-primary-heading mb-1">AI Recommendation</p>
            <p className="text-sm text-secondary-body">{analysis.recommendation}</p>
          </div>
        </div>
      </div>

      {/* Key Factors */}
      <div className="mb-6">
        <h3 className="text-sm text-primary-heading mb-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Key Factors Identified
        </h3>
        <div className="space-y-2">
          {analysis.keyFactors.map((factor, idx) => (
            <div key={idx} className="flex items-start gap-2 text-sm text-secondary-body p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <span className="text-xs mt-0.5">•</span>
              <span>{factor}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Tabs */}
      <Tabs defaultValue="macro" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="macro" className="text-xs">Macro</TabsTrigger>
          <TabsTrigger value="global" className="text-xs">Global</TabsTrigger>
          <TabsTrigger value="sentiment" className="text-xs">Sentiment</TabsTrigger>
          <TabsTrigger value="sectors" className="text-xs">Sectors</TabsTrigger>
        </TabsList>

        {/* Macro Tab */}
        <TabsContent value="macro" className="space-y-3 mt-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-3 border-slate-200/40">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-secondary-body">BI Rate</p>
                <Badge variant="outline" className="text-xs">{analysis.macro.biRateTrend}</Badge>
              </div>
              <p className="text-lg text-primary-heading">{analysis.macro.biRate.toFixed(2)}%</p>
            </div>

            <div className="glass-card p-3 border-slate-200/40">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-secondary-body">Inflation</p>
                <Badge variant="outline" className="text-xs">{analysis.macro.inflationTrend}</Badge>
              </div>
              <p className="text-lg text-primary-heading">{analysis.macro.inflationRate.toFixed(2)}%</p>
            </div>

            <div className="glass-card p-3 border-slate-200/40">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-secondary-body">GDP Growth</p>
                <Badge variant="outline" className="text-xs">{analysis.macro.gdpTrend}</Badge>
              </div>
              <p className="text-lg text-primary-heading">{analysis.macro.gdpGrowth.toFixed(2)}%</p>
            </div>

            <div className="glass-card p-3 border-slate-200/40">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-secondary-body">USD/IDR</p>
                <Badge 
                  variant="outline" 
                  className={`text-xs ${analysis.macro.usdIdrChange < 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                >
                  {analysis.macro.usdIdrChange >= 0 ? '+' : ''}{analysis.macro.usdIdrChange.toFixed(2)}%
                </Badge>
              </div>
              <p className="text-lg text-primary-heading">{analysis.macro.usdIdr.toLocaleString()}</p>
            </div>
          </div>
        </TabsContent>

        {/* Global Tab */}
        <TabsContent value="global" className="space-y-3 mt-4">
          <div className="space-y-2">
            {Object.entries({
              'S&P 500': analysis.global.sp500,
              'Nasdaq': analysis.global.nasdaq,
              'Nikkei 225': analysis.global.nikkei
            }).map(([name, data]) => (
              <div key={name} className="glass-card p-3 border-slate-200/40">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-secondary-body">{name}</p>
                    <p className="text-lg text-primary-heading">{data.value.toLocaleString('en-US', { maximumFractionDigits: 2 })}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant={data.trend === 'bullish' ? 'default' : 'secondary'} className="mb-1">
                      {data.trend}
                    </Badge>
                    <p className={`text-sm ${data.changePercent >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {data.changePercent >= 0 ? '+' : ''}{data.changePercent.toFixed(2)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-2">
              <div className="glass-card p-3 border-slate-200/40">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">🛢️</span>
                  <p className="text-xs text-secondary-body">Oil (Brent)</p>
                </div>
                <p className="text-lg text-primary-heading">${analysis.global.oilPrice.value.toFixed(2)}</p>
                <p className={`text-xs ${analysis.global.oilPrice.changePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {analysis.global.oilPrice.changePercent >= 0 ? '+' : ''}{analysis.global.oilPrice.changePercent.toFixed(2)}%
                </p>
              </div>

              <div className="glass-card p-3 border-slate-200/40">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">🥇</span>
                  <p className="text-xs text-secondary-body">Gold</p>
                </div>
                <p className="text-lg text-primary-heading">${analysis.global.goldPrice.value.toFixed(2)}</p>
                <p className={`text-xs ${analysis.global.goldPrice.changePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {analysis.global.goldPrice.changePercent >= 0 ? '+' : ''}{analysis.global.goldPrice.changePercent.toFixed(2)}%
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Sentiment Tab */}
        <TabsContent value="sentiment" className="space-y-3 mt-4">
          <div className="glass-card p-4 border-slate-200/40">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-secondary-body">IHSG Index</p>
                <p className="text-xl text-primary-heading">{analysis.sentiment.ihsgIndex.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <Badge className={analysis.sentiment.ihsgChangePercent >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}>
                  {analysis.sentiment.ihsgChangePercent >= 0 ? '+' : ''}{analysis.sentiment.ihsgChangePercent.toFixed(2)}%
                </Badge>
                <p className="text-xs text-secondary-body mt-1">{analysis.sentiment.sentiment}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-3 border-slate-200/40">
              <p className="text-xs text-secondary-body mb-1">Market Breadth</p>
              <p className="text-lg text-primary-heading capitalize">{analysis.sentiment.marketBreadth}</p>
              <p className="text-xs text-secondary-body mt-1">
                A/D Ratio: {analysis.sentiment.advanceDeclineRatio.toFixed(2)}
              </p>
            </div>

            <div className="glass-card p-3 border-slate-200/40">
              <p className="text-xs text-secondary-body mb-1">Volatility Index</p>
              <p className="text-lg text-primary-heading">{analysis.sentiment.volatilityIndex.toFixed(1)}</p>
              <p className="text-xs text-secondary-body mt-1">
                {analysis.sentiment.volatilityIndex < 30 ? 'Low' : analysis.sentiment.volatilityIndex < 50 ? 'Moderate' : 'High'}
              </p>
            </div>

            <div className="glass-card p-3 border-slate-200/40 col-span-2">
              <p className="text-xs text-secondary-body mb-1">Foreign Flow</p>
              <p className={`text-lg ${analysis.sentiment.foreignFlow.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {analysis.sentiment.foreignFlow.net >= 0 ? '+' : ''}Rp {analysis.sentiment.foreignFlow.net.toFixed(1)}T
              </p>
              <p className="text-xs text-secondary-body mt-1 capitalize">
                Trend: {analysis.sentiment.foreignFlow.trend}
              </p>
            </div>
          </div>
        </TabsContent>

        {/* Sectors Tab */}
        <TabsContent value="sectors" className="space-y-2 mt-4">
          {analysis.sectors.map(sector => (
            <div key={sector.sector} className="glass-card p-3 border-slate-200/40">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm text-primary-heading">{sector.sector}</p>
                  <Badge variant="outline" className="text-xs capitalize">{sector.trend}</Badge>
                </div>
                <p className={`text-sm ${sector.performance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {sector.performance >= 0 ? '+' : ''}{sector.performance.toFixed(2)}%
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={sector.relativeStrength} className="h-1.5 flex-1" />
                <span className="text-xs text-secondary-body">{sector.relativeStrength}</span>
              </div>
              <p className="text-xs text-muted-body mt-1 capitalize">Momentum: {sector.momentum}</p>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      {/* Last Updated */}
      <p className="text-xs text-muted-body text-center mt-4">
        Last updated: {new Date(analysis.lastUpdated).toLocaleTimeString('id-ID')}
      </p>
    </Card>
  );
}
