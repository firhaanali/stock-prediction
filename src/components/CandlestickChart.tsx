import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { CandlestickChart as CandleIcon, TrendingUp, Loader2, Activity } from 'lucide-react';
import { fetchHistoricalData, formatIDR, formatDate, type HistoricalData, INDONESIAN_STOCKS } from '../utils/stockService';
import { StockSelector } from './StockSelector';

interface CandlestickData extends HistoricalData {
  color: string;
  candleHigh: number;
  candleLow: number;
}

export function CandlestickChart() {
  const [stockCode, setStockCode] = useState('BBCA');
  const [chartData, setChartData] = useState<CandlestickData[]>([]);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<'7' | '30' | '90'>('30');

  useEffect(() => {
    loadCandlestickData();
  }, []);

  const loadCandlestickData = async () => {
    setLoading(true);
    try {
      const days = parseInt(period);
      const historicalData = await fetchHistoricalData(stockCode, days);
      
      const candleData: CandlestickData[] = historicalData.map(d => ({
        ...d,
        color: d.close >= d.open ? '#10b981' : '#ef4444',
        candleHigh: Math.max(d.open, d.close),
        candleLow: Math.min(d.open, d.close),
      }));
      
      setChartData(candleData);
    } catch (error) {
      console.error('Failed to load candlestick data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadData = () => {
    loadCandlestickData();
  };

  // Calculate technical indicators
  const calculateSMA = (data: CandlestickData[], period: number) => {
    return data.map((item, index) => {
      if (index < period - 1) return null;
      const slice = data.slice(index - period + 1, index + 1);
      const sum = slice.reduce((acc, d) => acc + d.close, 0);
      return sum / period;
    });
  };

  const sma20 = calculateSMA(chartData, 20);
  const sma50 = calculateSMA(chartData, Math.min(50, chartData.length));

  const dataWithIndicators = chartData.map((item, index) => ({
    ...item,
    sma20: sma20[index],
    sma50: sma50[index],
  }));

  const CustomCandlestick = (props: any) => {
    const { x, y, width, height, payload } = props;
    
    if (!payload) return null;
    
    const isGreen = payload.close >= payload.open;
    const color = isGreen ? '#10b981' : '#ef4444';
    
    // Wick (high-low line)
    const wickX = x + width / 2;
    const wickTop = y - (payload.high - payload.candleHigh) * (height / (payload.candleLow - payload.candleHigh || 1));
    const wickBottom = y + height + (payload.candleLow - payload.low) * (height / (payload.candleLow - payload.candleHigh || 1));
    
    return (
      <g>
        <line
          x1={wickX}
          y1={wickTop}
          x2={wickX}
          y2={wickBottom}
          stroke={color}
          strokeWidth={1}
        />
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={color}
          stroke={color}
        />
      </g>
    );
  };

  return (
    <Card className="glass-card p-6 shadow-xl border-slate-200/40 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl blur-md opacity-60 pointer-events-none" />
              <div className="relative w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                <CandleIcon className="w-5 h-5 text-white" />
              </div>
            </div>
            <h2 className="text-slate-900">Analisis Candlestick Chart</h2>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <StockSelector
          value={stockCode}
          onChange={setStockCode}
          disabled={loading}
          label="Pilih Saham"
        />
        
        <div>
          <label className="text-gray-700 mb-2 block">Periode</label>
          <div className="flex gap-2">
            <Button
              variant={period === '7' ? 'default' : 'outline'}
              onClick={() => setPeriod('7')}
              disabled={loading}
              className="flex-1"
            >
              7 Hari
            </Button>
            <Button
              variant={period === '30' ? 'default' : 'outline'}
              onClick={() => setPeriod('30')}
              disabled={loading}
              className="flex-1"
            >
              30 Hari
            </Button>
            <Button
              variant={period === '90' ? 'default' : 'outline'}
              onClick={() => setPeriod('90')}
              disabled={loading}
              className="flex-1"
            >
              90 Hari
            </Button>
          </div>
        </div>
      </div>

      <Button
        onClick={handleLoadData}
        disabled={loading}
        className="w-full mb-6 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 text-white"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Memuat Data...
          </>
        ) : (
          <>
            <Activity className="w-4 h-4 mr-2" />
            Tampilkan Chart
          </>
        )}
      </Button>

      {chartData.length > 0 && (
        <Tabs defaultValue="candlestick" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="candlestick">Candlestick</TabsTrigger>
            <TabsTrigger value="indicators">Dengan Indikator</TabsTrigger>
          </TabsList>
          
          <TabsContent value="candlestick">
            <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-lg p-4">
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => formatDate(value)}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload[0]) return null;
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
                          <p className="text-sm mb-2">{formatDate(data.date)}</p>
                          <div className="space-y-1 text-xs">
                            <p className="text-gray-600">Open: <span className="text-gray-900">{formatIDR(data.open)}</span></p>
                            <p className="text-gray-600">High: <span className="text-green-600">{formatIDR(data.high)}</span></p>
                            <p className="text-gray-600">Low: <span className="text-red-600">{formatIDR(data.low)}</span></p>
                            <p className="text-gray-600">Close: <span className="text-gray-900">{formatIDR(data.close)}</span></p>
                            <p className="text-gray-600">Volume: <span className="text-gray-900">{data.volume.toLocaleString('id-ID')}</span></p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="candleLow"
                    fill="#8884d8"
                    shape={<CustomCandlestick />}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>
          
          <TabsContent value="indicators">
            <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-lg p-4">
              <div className="flex items-center gap-4 mb-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-0.5 bg-blue-500" />
                  <span className="text-gray-600">SMA 20</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-0.5 bg-orange-500" />
                  <span className="text-gray-600">SMA 50</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={dataWithIndicators}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => formatDate(value)}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    formatter={(value: number) => formatIDR(value)}
                    labelStyle={{ color: '#374151' }}
                  />
                  <Bar
                    dataKey="candleLow"
                    fill="#8884d8"
                    shape={<CustomCandlestick />}
                  />
                  <Line
                    type="monotone"
                    dataKey="sma20"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    name="SMA 20"
                  />
                  <Line
                    type="monotone"
                    dataKey="sma50"
                    stroke="#f97316"
                    strokeWidth={2}
                    dot={false}
                    name="SMA 50"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </Card>
  );
}
