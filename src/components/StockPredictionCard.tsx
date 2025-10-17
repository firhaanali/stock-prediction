import { useState } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { StockSelector } from './StockSelector';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, Sparkles, Loader2, AlertCircle, Brain, CheckCircle2, XCircle, MinusCircle } from 'lucide-react';
import {
  fetchStockQuote,
  formatIDR,
  formatDate,
  type StockQuote,
} from '../utils/stockService';
import { generateMockEnsemblePrediction, type EnsemblePrediction } from '../utils/backendService';

interface ChartDataPoint {
  date: string;
  actual: number | null;
  ensemble: number | null;
  lstm: number | null;
  gru: number | null;
  transformer: number | null;
}

interface PredictionResult {
  currentPrice: number;
  prediction: EnsemblePrediction;
  chartData: ChartDataPoint[];
  stockInfo: StockQuote;
}

export function StockPredictionCard() {
  const [stockCode, setStockCode] = useState('BBCA');
  const [period, setPeriod] = useState('7');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null);

  const handlePredict = async () => {
    if (!stockCode.trim()) {
      setError('Mohon masukkan kode saham');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch current stock quote
      const quote = await fetchStockQuote(stockCode);

      // Generate ensemble prediction
      // In production, replace with: await predictStockEnsemble(stockCode, parseInt(period))
      const ensemblePrediction = await generateMockEnsemblePrediction(stockCode, quote.price);

      // Prepare chart data - show last 7 days actual + ensemble prediction
      const chartData: ChartDataPoint[] = [];
      
      // Add historical data points (simplified - last 7 days)
      for (let i = 7; i >= 1; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        chartData.push({
          date: formatDate(date.toISOString()),
          actual: quote.price * (0.98 + Math.random() * 0.04),
          ensemble: null,
          lstm: null,
          gru: null,
          transformer: null,
        });
      }

      // Add transition point
      chartData.push({
        date: formatDate(new Date().toISOString()),
        actual: quote.price,
        ensemble: quote.price,
        lstm: quote.price,
        gru: quote.price,
        transformer: quote.price,
      });

      // Add predicted data points
      ensemblePrediction.predictions.forEach((pred, idx) => {
        const modelPreds = ensemblePrediction.model_predictions;
        chartData.push({
          date: formatDate(pred.date),
          actual: null,
          ensemble: pred.price,
          lstm: modelPreds[0].prediction * (1 + (idx * 0.005)),
          gru: modelPreds[1].prediction * (1 + (idx * 0.005)),
          transformer: modelPreds[2].prediction * (1 + (idx * 0.005)),
        });
      });

      setPredictionResult({
        currentPrice: quote.price,
        prediction: ensemblePrediction,
        chartData,
        stockInfo: quote,
      });
    } catch (err) {
      setError('Gagal mengambil data saham. Silakan coba lagi.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getSignalIcon = (signal: string) => {
    if (signal === 'BUY') return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
    if (signal === 'SELL') return <XCircle className="w-4 h-4 text-rose-600" />;
    return <MinusCircle className="w-4 h-4 text-slate-600" />;
  };

  const getSignalColor = (signal: string) => {
    if (signal === 'BUY') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (signal === 'SELL') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  return (
    <Card className="glass-card p-6 shadow-xl h-full flex flex-col border-slate-200/40 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl blur-md opacity-60 pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h2 className="text-slate-900">Prediksi Tren Saham</h2>
              <p className="text-xs text-slate-600">Hybrid AI Model Ensemble</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-200/40">
            <Brain className="w-4 h-4 text-purple-600" />
            <span className="text-xs text-purple-700">3 Models</span>
          </div>
        </div>
      </div>

      <div className="space-y-4 mb-6">
        <StockSelector
          value={stockCode}
          onChange={setStockCode}
          disabled={loading}
        />

        <div>
          <Label htmlFor="period" className="text-gray-700 mb-2 block">Periode Prediksi</Label>
          <Select value={period} onValueChange={setPeriod} disabled={loading}>
            <SelectTrigger id="period" className="bg-gray-50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 Hari ke Depan</SelectItem>
              <SelectItem value="3">3 Hari ke Depan</SelectItem>
              <SelectItem value="7">7 Hari ke Depan</SelectItem>
              <SelectItem value="30">30 Hari ke Depan</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={handlePredict}
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-700 hover:to-purple-600 text-white"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Memproses Ensemble...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Prediksi Hybrid AI
            </>
          )}
        </Button>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}
      </div>

      {predictionResult && (
        <div className="flex-1 flex flex-col space-y-4">
          {/* Ensemble Signal Badge */}
          <div className={`glass-card rounded-xl p-4 border flex items-center justify-between ${getSignalColor(predictionResult.prediction.ensemble_signal)}`}>
            <div className="flex items-center gap-3">
              {getSignalIcon(predictionResult.prediction.ensemble_signal)}
              <div>
                <p className="text-xs uppercase tracking-wider opacity-80">Ensemble Signal</p>
                <p className="font-semibold">{predictionResult.prediction.ensemble_signal}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs opacity-80">Confidence</p>
              <p className="font-semibold">{(predictionResult.prediction.ensemble_confidence * 100).toFixed(1)}%</p>
            </div>
          </div>

          {/* Chart */}
          <div className="glass-card bg-gradient-to-br from-purple-50 to-indigo-50/50 rounded-xl p-4 flex-1 min-h-[280px] border-purple-200/40">
            <p className="text-sm text-purple-700 mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              <span>{predictionResult.stockInfo.symbol} - Ensemble Prediction</span>
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={predictionResult.chartData}>
                <defs>
                  <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="colorEnsemble" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 11 }} 
                  stroke="#64748b"
                />
                <YAxis 
                  tick={{ fontSize: 11 }} 
                  domain={['auto', 'auto']}
                  stroke="#64748b"
                  tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: number) => formatIDR(value)}
                  labelStyle={{ color: '#374151', fontWeight: 600 }}
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    fontSize: '12px'
                  }}
                />
                <Legend 
                  wrapperStyle={{ fontSize: '11px' }}
                  iconType="line"
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="#8b5cf6"
                  fill="url(#colorActual)"
                  strokeWidth={3}
                  name="Aktual"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="ensemble"
                  stroke="#06b6d4"
                  fill="url(#colorEnsemble)"
                  strokeWidth={3}
                  strokeDasharray="5 5"
                  name="Ensemble"
                  connectNulls={true}
                />
                <Area
                  type="monotone"
                  dataKey="lstm"
                  stroke="#10b981"
                  fill="none"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  name="LSTM"
                  connectNulls={true}
                  opacity={0.5}
                />
                <Area
                  type="monotone"
                  dataKey="gru"
                  stroke="#f59e0b"
                  fill="none"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  name="GRU"
                  connectNulls={true}
                  opacity={0.5}
                />
                <Area
                  type="monotone"
                  dataKey="transformer"
                  stroke="#ec4899"
                  fill="none"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  name="Transformer"
                  connectNulls={true}
                  opacity={0.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Model Consensus */}
          <div className="glass-card bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-4 border-slate-200/40">
            <p className="text-xs text-slate-600 uppercase tracking-wider mb-3">Model Consensus</p>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <span className="text-sm font-semibold text-emerald-700">{predictionResult.prediction.consensus.buy}</span>
                </div>
                <span className="text-xs text-slate-600">BUY</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <span className="text-sm font-semibold text-slate-700">{predictionResult.prediction.consensus.hold}</span>
                </div>
                <span className="text-xs text-slate-600">HOLD</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center">
                  <span className="text-sm font-semibold text-rose-700">{predictionResult.prediction.consensus.sell}</span>
                </div>
                <span className="text-xs text-slate-600">SELL</span>
              </div>
            </div>
            
            {/* Individual Model Predictions */}
            <div className="space-y-2">
              {predictionResult.prediction.model_predictions.map((model) => (
                <div key={model.model} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className={`w-1 h-1 rounded-full ${
                      model.model === 'LSTM' ? 'bg-emerald-500' :
                      model.model === 'GRU' ? 'bg-amber-500' :
                      'bg-pink-500'
                    }`} />
                    <span className="text-slate-700">{model.model}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded ${getSignalColor(model.signal)} text-[10px]`}>
                      {model.signal}
                    </span>
                    <span className="text-slate-500">{(model.accuracy * 100).toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Prediction Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-card bg-gradient-to-br from-slate-50 to-slate-100/50 rounded-xl p-3 border-slate-200/40">
              <p className="text-xs text-slate-600 mb-1.5 uppercase tracking-wider">Harga Saat Ini</p>
              <p className="text-slate-900">{formatIDR(predictionResult.currentPrice)}</p>
              <p className={`text-xs mt-1 flex items-center gap-1 ${predictionResult.stockInfo.change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {predictionResult.stockInfo.change >= 0 ? '↑' : '↓'}
                {predictionResult.stockInfo.changePercent.toFixed(2)}%
              </p>
            </div>
            <div className="glass-card bg-gradient-to-br from-cyan-50 to-blue-50/50 rounded-xl p-3 border-cyan-200/40">
              <p className="text-xs text-slate-600 mb-1.5 uppercase tracking-wider">Prediksi {period} Hari</p>
              <p className="text-cyan-700">{formatIDR(predictionResult.prediction.ensemble_prediction)}</p>
              <p className={`text-xs mt-1 flex items-center gap-1 ${
                predictionResult.prediction.predicted_change_percent >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                {predictionResult.prediction.predicted_change_percent >= 0 ? '↑' : '↓'}
                {Math.abs(predictionResult.prediction.predicted_change_percent).toFixed(2)}%
              </p>
            </div>
            <div className="glass-card bg-gradient-to-br from-purple-50 to-indigo-50/50 rounded-xl p-3 border-purple-200/40">
              <p className="text-xs text-slate-600 mb-1.5 uppercase tracking-wider">Ensemble Confidence</p>
              <p className="text-purple-700">{(predictionResult.prediction.ensemble_confidence * 100).toFixed(1)}%</p>
              <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all"
                  style={{ width: `${predictionResult.prediction.ensemble_confidence * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
