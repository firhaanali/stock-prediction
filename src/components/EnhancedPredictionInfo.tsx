import { Info, TrendingUp, Globe, Brain, Zap } from 'lucide-react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface EnhancedPredictionInfoProps {
  externalScore?: number;
  marketRegime?: string;
  riskLevel?: string;
}

export function EnhancedPredictionInfo({ externalScore, marketRegime, riskLevel }: EnhancedPredictionInfoProps) {
  if (!externalScore) {
    return null;
  }

  const getScoreColor = (score: number): string => {
    if (score >= 70) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 55) return 'text-blue-600 dark:text-blue-400';
    if (score >= 45) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const getScoreBg = (score: number): string => {
    if (score >= 70) return 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800';
    if (score >= 55) return 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800';
    if (score >= 45) return 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800';
    return 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800';
  };

  return (
    <div className={`p-4 rounded-xl border ${getScoreBg(externalScore)} mt-4`}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="text-sm text-primary-heading">Enhanced with External Factors</h4>
            <Badge variant="outline" className="text-xs">
              <Zap className="w-3 h-3 mr-1" />
              AI Powered
            </Badge>
          </div>
          <p className="text-xs text-secondary-body mb-3">
            Prediksi ini diperkuat dengan analisis faktor eksternal: makro ekonomi, market global, dan sentiment analysis.
          </p>
          
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Globe className="w-3 h-3 text-secondary-body" />
                <p className="text-xs text-secondary-body">Market Health</p>
              </div>
              <p className={`text-lg ${getScoreColor(externalScore)}`}>{externalScore}/100</p>
            </div>
            
            {marketRegime && (
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <TrendingUp className="w-3 h-3 text-secondary-body" />
                  <p className="text-xs text-secondary-body">Regime</p>
                </div>
                <p className="text-sm text-primary-heading capitalize">{marketRegime}</p>
              </div>
            )}
            
            {riskLevel && (
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Info className="w-3 h-3 text-secondary-body" />
                  <p className="text-xs text-secondary-body">Risk</p>
                </div>
                <p className="text-sm text-primary-heading capitalize">{riskLevel}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
