import { Card } from './ui/card';
import { Activity, TrendingUp, TrendingDown, Minus, LineChart as LineChartIcon } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import type { TechnicalIndicators as TechnicalIndicatorsType } from '../utils/alphaVantageService';

interface TechnicalIndicatorsProps {
  indicators: TechnicalIndicatorsType | null;
  loading?: boolean;
}

export function TechnicalIndicators({ indicators, loading }: TechnicalIndicatorsProps) {
  if (loading) {
    return (
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-indigo-600" />
          <h3 className="text-slate-900">Indikator Teknikal</h3>
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  if (!indicators) {
    return (
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-indigo-600" />
          <h3 className="text-slate-900">Indikator Teknikal</h3>
        </div>
        <p className="text-sm text-slate-600">Data indikator tidak tersedia</p>
      </Card>
    );
  }

  const getRSIColor = (value: number) => {
    if (value > 70) return 'text-rose-600 bg-rose-50';
    if (value < 30) return 'text-emerald-600 bg-emerald-50';
    return 'text-slate-600 bg-slate-50';
  };

  const getRSISignal = (signal: string) => {
    if (signal === 'overbought') return { text: 'Overbought', color: 'text-rose-600' };
    if (signal === 'oversold') return { text: 'Oversold', color: 'text-emerald-600' };
    return { text: 'Neutral', color: 'text-slate-600' };
  };

  const getMACDTrendIcon = (trend: string) => {
    if (trend === 'bullish') return <TrendingUp className="w-4 h-4 text-emerald-600" />;
    if (trend === 'bearish') return <TrendingDown className="w-4 h-4 text-rose-600" />;
    return <Minus className="w-4 h-4 text-slate-600" />;
  };

  const getMACDTrendColor = (trend: string) => {
    if (trend === 'bullish') return 'bg-emerald-50 text-emerald-700';
    if (trend === 'bearish') return 'bg-rose-50 text-rose-700';
    return 'bg-slate-50 text-slate-700';
  };

  return (
    <div className="space-y-6">
      {/* RSI Card */}
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-slate-900">RSI (14)</h3>
                <p className="text-xs text-slate-600">Relative Strength Index</p>
              </div>
            </div>
            <div className={`px-4 py-2 rounded-xl ${getRSIColor(indicators.rsi.current)}`}>
              <p className="text-2xl">{indicators.rsi.current.toFixed(1)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm text-slate-600">Signal:</span>
            <span className={`text-sm ${getRSISignal(indicators.rsi.signal).color}`}>
              {getRSISignal(indicators.rsi.signal).text}
            </span>
          </div>

          <div className="h-24 -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={indicators.rsi.data.slice(0, 14).reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" hide />
                <YAxis domain={[0, 100]} hide />
                <Tooltip
                  formatter={(value: number) => [value.toFixed(1), 'RSI']}
                  labelFormatter={(label) => `Date: ${label}`}
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    fontSize: '12px'
                  }}
                />
                <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="3 3" />
                <ReferenceLine y={30} stroke="#10b981" strokeDasharray="3 3" />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#6366f1" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      {/* MACD Card */}
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                <LineChartIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-slate-900">MACD</h3>
                <p className="text-xs text-slate-600">Moving Average Convergence Divergence</p>
              </div>
            </div>
            <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${getMACDTrendColor(indicators.macd.trend)}`}>
              {getMACDTrendIcon(indicators.macd.trend)}
              <span className="text-sm capitalize">{indicators.macd.trend}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="glass-card bg-gradient-to-br from-blue-50 to-cyan-50/50 rounded-lg p-3 border-blue-200/40">
              <p className="text-xs text-slate-600 mb-1">MACD</p>
              <p className="text-sm text-blue-700">{indicators.macd.macd.toFixed(2)}</p>
            </div>
            <div className="glass-card bg-gradient-to-br from-indigo-50 to-purple-50/50 rounded-lg p-3 border-indigo-200/40">
              <p className="text-xs text-slate-600 mb-1">Signal</p>
              <p className="text-sm text-indigo-700">{indicators.macd.signal.toFixed(2)}</p>
            </div>
            <div className={`glass-card rounded-lg p-3 ${
              indicators.macd.histogram > 0 
                ? 'bg-gradient-to-br from-emerald-50 to-teal-50/50 border-emerald-200/40' 
                : 'bg-gradient-to-br from-rose-50 to-red-50/50 border-rose-200/40'
            }`}>
              <p className="text-xs text-slate-600 mb-1">Histogram</p>
              <p className={`text-sm ${indicators.macd.histogram > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {indicators.macd.histogram.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Moving Averages Card */}
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-slate-900">Moving Averages</h3>
              <p className="text-xs text-slate-600">Simple Moving Averages</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card bg-gradient-to-br from-amber-50 to-orange-50/50 rounded-lg p-4 border-amber-200/40">
              <p className="text-xs text-slate-600 mb-2">SMA 20</p>
              <p className="text-xl text-amber-700">{indicators.sma20.current.toFixed(0)}</p>
              <p className="text-xs text-slate-500 mt-1">20-day average</p>
            </div>
            <div className="glass-card bg-gradient-to-br from-orange-50 to-red-50/50 rounded-lg p-4 border-orange-200/40">
              <p className="text-xs text-slate-600 mb-2">SMA 50</p>
              <p className="text-xl text-orange-700">{indicators.sma50.current.toFixed(0)}</p>
              <p className="text-xs text-slate-500 mt-1">50-day average</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Bollinger Bands Card */}
      <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-slate-900">Bollinger Bands</h3>
                <p className="text-xs text-slate-600">Volatility Indicator</p>
              </div>
            </div>
            <div className={`px-3 py-1.5 rounded-lg text-sm ${
              indicators.bollingerBands.position === 'above' ? 'bg-rose-50 text-rose-700' :
              indicators.bollingerBands.position === 'below' ? 'bg-emerald-50 text-emerald-700' :
              'bg-slate-50 text-slate-700'
            }`}>
              {indicators.bollingerBands.position === 'above' ? '↑ Above' :
               indicators.bollingerBands.position === 'below' ? '↓ Below' : '• Inside'}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Upper Band</span>
              <span className="text-sm text-rose-700">{indicators.bollingerBands.upper.toFixed(0)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Middle Band</span>
              <span className="text-sm text-slate-900">{indicators.bollingerBands.middle.toFixed(0)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Lower Band</span>
              <span className="text-sm text-emerald-700">{indicators.bollingerBands.lower.toFixed(0)}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
