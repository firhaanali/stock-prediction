import { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { TrendingUp, Activity, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { fetchStockQuote, fetchHistoricalData, formatIDR, type HistoricalData } from '../utils/stockService';

interface CandleData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
}

interface AdvancedCandlestickChartProps {
  stockCode?: string;
  height?: number;
}

export function AdvancedCandlestickChart({ 
  stockCode = 'BBCA.JK', 
  height = 500 
}: AdvancedCandlestickChartProps) {
  const [candleData, setCandleData] = useState<CandleData[]>([]);
  const [timeframe, setTimeframe] = useState<'1D' | '1W' | '1M' | '3M' | '6M' | '1Y'>('3M');
  const [loading, setLoading] = useState(true);
  const [hoveredCandle, setHoveredCandle] = useState<CandleData | null>(null);
  const [hoveredVolume, setHoveredVolume] = useState<number | null>(null);
  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number } | null>(null);
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [priceChangePercent, setPriceChangePercent] = useState<number>(0);

  useEffect(() => {
    loadData();
  }, [stockCode, timeframe]);

  const loadData = async () => {
    setLoading(true);
    try {
      const quote = await fetchStockQuote(stockCode);
      setCurrentPrice(quote.price);
      setPriceChange(quote.change);
      setPriceChangePercent(quote.changePercent);

      const days = timeframe === '1D' ? 1 : timeframe === '1W' ? 7 : timeframe === '1M' ? 30 : timeframe === '3M' ? 90 : timeframe === '6M' ? 180 : 365;
      const historical = await fetchHistoricalData(stockCode, days);

      const candles: CandleData[] = historical.map((item) => ({
        date: new Date(item.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
        volume: item.volume || 0,
        change: item.close - item.open,
      }));

      setCandleData(candles);
    } catch (error) {
      console.error('Failed to load chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateScale = () => {
    if (candleData.length === 0) return { minPrice: 0, maxPrice: 10000, priceRange: 10000, maxVolume: 1000000 };

    const prices = candleData.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;
    const padding = priceRange * 0.1;
    
    const maxVolume = Math.max(...candleData.map(d => d.volume));

    return {
      minPrice: minPrice - padding,
      maxPrice: maxPrice + padding,
      priceRange: priceRange + padding * 2,
      maxVolume: maxVolume * 1.2,
    };
  };

  const { minPrice, maxPrice, priceRange, maxVolume } = calculateScale();

  const chartHeight = height - 150; // Reserve space for volume
  const volumeHeight = 100;
  const chartWidth = 1200;
  const candleWidth = Math.max(3, Math.min(12, chartWidth / candleData.length - 2));
  const spacing = 2;

  const priceToY = (price: number) => {
    return chartHeight - ((price - minPrice) / priceRange) * chartHeight;
  };

  const volumeToHeight = (volume: number) => {
    return (volume / maxVolume) * volumeHeight;
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setCursorPosition({ x, y });

    // Find hovered candle
    const index = Math.floor(x / (candleWidth + spacing));
    if (index >= 0 && index < candleData.length) {
      setHoveredCandle(candleData[index]);
      
      // Check if hovering over volume bar
      if (y > chartHeight && y < chartHeight + volumeHeight) {
        setHoveredVolume(candleData[index].volume);
      } else {
        setHoveredVolume(null);
      }
    }
  };

  const handleMouseLeave = () => {
    setHoveredCandle(null);
    setHoveredVolume(null);
    setCursorPosition(null);
  };

  const formatVolume = (vol: number) => {
    if (vol >= 1000000000) return `${(vol / 1000000000).toFixed(2)}B`;
    if (vol >= 1000000) return `${(vol / 1000000).toFixed(2)}M`;
    if (vol >= 1000) return `${(vol / 1000).toFixed(0)}K`;
    return vol.toString();
  };

  const timeframes: Array<'1D' | '1W' | '1M' | '3M' | '6M' | '1Y'> = ['1D', '1W', '1M', '3M', '6M', '1Y'];

  return (
    <Card className="glass-card p-6 border-slate-200/40 shadow-xl relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 opacity-95" />
      
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white flex items-center gap-2">
                {stockCode}
                <span className={`text-sm px-2 py-0.5 rounded ${
                  priceChange >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}>
                  {priceChange >= 0 ? '+' : ''}{priceChangePercent.toFixed(2)}%
                </span>
              </h3>
              <p className="text-xs text-slate-400">Real-time Candlestick Chart</p>
            </div>
          </div>

          {/* Timeframe Selector */}
          <div className="flex items-center gap-1 bg-slate-800/50 rounded-lg p-1 border border-slate-700/50">
            {timeframes.map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-md text-xs transition-all ${
                  timeframe === tf
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Tools */}
          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/70 transition-all">
              <ZoomIn className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/70 transition-all">
              <ZoomOut className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 rounded-lg bg-slate-800/50 border border-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/70 transition-all">
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Price Display */}
        <div className="mb-4 flex items-end gap-4">
          <div>
            <p className="text-3xl text-white">{formatIDR(hoveredCandle?.close || currentPrice)}</p>
            <p className={`text-sm ${(hoveredCandle?.change || priceChange) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {(hoveredCandle?.change || priceChange) >= 0 ? '▲' : '▼'} {formatIDR(Math.abs(hoveredCandle?.change || priceChange))}
            </p>
          </div>
          
          {hoveredCandle && (
            <div className="flex gap-6 text-xs">
              <div>
                <span className="text-slate-500">Open:</span>
                <span className="text-slate-300 ml-2">{formatIDR(hoveredCandle.open)}</span>
              </div>
              <div>
                <span className="text-slate-500">High:</span>
                <span className="text-emerald-400 ml-2">{formatIDR(hoveredCandle.high)}</span>
              </div>
              <div>
                <span className="text-slate-500">Low:</span>
                <span className="text-rose-400 ml-2">{formatIDR(hoveredCandle.low)}</span>
              </div>
              <div>
                <span className="text-slate-500">Close:</span>
                <span className="text-slate-300 ml-2">{formatIDR(hoveredCandle.close)}</span>
              </div>
              <div>
                <span className="text-slate-500">Vol:</span>
                <span className="text-cyan-400 ml-2">{formatVolume(hoveredCandle.volume)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Chart */}
        {loading ? (
          <div className="flex items-center justify-center" style={{ height: height - 50 }}>
            <div className="text-slate-400">Loading chart data...</div>
          </div>
        ) : (
          <div className="relative bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
            <svg
              width="100%"
              height={height}
              viewBox={`0 0 ${chartWidth} ${height}`}
              preserveAspectRatio="none"
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              className="cursor-crosshair"
            >
              {/* Grid Lines */}
              <defs>
                <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(148, 163, 184, 0.1)" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width={chartWidth} height={chartHeight} fill="url(#grid)" />

              {/* Price Levels */}
              {[0, 0.25, 0.5, 0.75, 1].map((level) => {
                const y = chartHeight * level;
                const price = maxPrice - (priceRange * level);
                return (
                  <g key={level}>
                    <line
                      x1={0}
                      y1={y}
                      x2={chartWidth}
                      y2={y}
                      stroke="rgba(148, 163, 184, 0.15)"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={chartWidth - 80}
                      y={y - 5}
                      fill="rgba(148, 163, 184, 0.6)"
                      fontSize="11"
                      fontFamily="monospace"
                    >
                      {formatIDR(price)}
                    </text>
                  </g>
                );
              })}

              {/* Candlesticks */}
              {candleData.map((candle, index) => {
                const x = index * (candleWidth + spacing);
                const isBullish = candle.close >= candle.open;
                const color = isBullish ? '#10b981' : '#ef4444';
                const bodyTop = priceToY(Math.max(candle.open, candle.close));
                const bodyBottom = priceToY(Math.min(candle.open, candle.close));
                const bodyHeight = Math.max(bodyBottom - bodyTop, 1);
                const wickTop = priceToY(candle.high);
                const wickBottom = priceToY(candle.low);

                return (
                  <g key={index} opacity={hoveredCandle === candle ? 1 : 0.9}>
                    {/* Wick */}
                    <line
                      x1={x + candleWidth / 2}
                      y1={wickTop}
                      x2={x + candleWidth / 2}
                      y2={wickBottom}
                      stroke={color}
                      strokeWidth="1.5"
                    />
                    
                    {/* Body */}
                    <rect
                      x={x}
                      y={bodyTop}
                      width={candleWidth}
                      height={bodyHeight}
                      fill={isBullish ? color : color}
                      stroke={color}
                      strokeWidth="1"
                      rx="1"
                    />
                  </g>
                );
              })}

              {/* Volume Bars */}
              <g transform={`translate(0, ${chartHeight + 10})`}>
                {candleData.map((candle, index) => {
                  const x = index * (candleWidth + spacing);
                  const volumeBarHeight = volumeToHeight(candle.volume);
                  const isBullish = candle.close >= candle.open;
                  const color = isBullish ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)';

                  return (
                    <rect
                      key={index}
                      x={x}
                      y={volumeHeight - volumeBarHeight}
                      width={candleWidth}
                      height={volumeBarHeight}
                      fill={hoveredVolume === candle.volume ? (isBullish ? '#10b981' : '#ef4444') : color}
                      rx="1"
                    />
                  );
                })}
                
                {/* Volume axis label */}
                <text x="5" y="15" fill="rgba(148, 163, 184, 0.6)" fontSize="10">
                  Volume
                </text>
              </g>

              {/* Crosshair */}
              {cursorPosition && (
                <>
                  {/* Vertical line */}
                  <line
                    x1={cursorPosition.x}
                    y1={0}
                    x2={cursorPosition.x}
                    y2={height}
                    stroke="rgba(99, 102, 241, 0.5)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  {/* Horizontal line */}
                  <line
                    x1={0}
                    y1={cursorPosition.y}
                    x2={chartWidth}
                    y2={cursorPosition.y}
                    stroke="rgba(99, 102, 241, 0.5)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  {/* Price label */}
                  {cursorPosition.y < chartHeight && (
                    <g>
                      <rect
                        x={chartWidth - 100}
                        y={cursorPosition.y - 12}
                        width="90"
                        height="24"
                        fill="rgba(99, 102, 241, 0.9)"
                        rx="4"
                      />
                      <text
                        x={chartWidth - 55}
                        y={cursorPosition.y + 5}
                        fill="white"
                        fontSize="11"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {formatIDR(maxPrice - ((cursorPosition.y / chartHeight) * priceRange))}
                      </text>
                    </g>
                  )}
                </>
              )}

              {/* Date Labels */}
              <g transform={`translate(0, ${height - 25})`}>
                {candleData.filter((_, i) => i % Math.ceil(candleData.length / 8) === 0).map((candle, index) => {
                  const actualIndex = candleData.indexOf(candle);
                  const x = actualIndex * (candleWidth + spacing);
                  return (
                    <text
                      key={index}
                      x={x + candleWidth / 2}
                      y="15"
                      fill="rgba(148, 163, 184, 0.6)"
                      fontSize="10"
                      textAnchor="middle"
                    >
                      {candle.date}
                    </text>
                  );
                })}
              </g>
            </svg>

            {/* Tooltip */}
            {hoveredCandle && cursorPosition && (
              <div
                className="absolute pointer-events-none bg-slate-800/95 border border-slate-600 rounded-lg p-3 shadow-xl"
                style={{
                  left: Math.min(cursorPosition.x + 10, chartWidth - 200),
                  top: Math.min(cursorPosition.y + 10, height - 150),
                }}
              >
                <p className="text-xs text-slate-400 mb-2">{hoveredCandle.date}</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <span className="text-slate-500">Open:</span>
                  <span className="text-white text-right">{formatIDR(hoveredCandle.open)}</span>
                  
                  <span className="text-slate-500">High:</span>
                  <span className="text-emerald-400 text-right">{formatIDR(hoveredCandle.high)}</span>
                  
                  <span className="text-slate-500">Low:</span>
                  <span className="text-rose-400 text-right">{formatIDR(hoveredCandle.low)}</span>
                  
                  <span className="text-slate-500">Close:</span>
                  <span className="text-white text-right">{formatIDR(hoveredCandle.close)}</span>
                  
                  <span className="text-slate-500">Volume:</span>
                  <span className="text-cyan-400 text-right">{formatVolume(hoveredCandle.volume)}</span>
                  
                  <span className="text-slate-500">Change:</span>
                  <span className={`text-right ${hoveredCandle.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {hoveredCandle.change >= 0 ? '+' : ''}{formatIDR(hoveredCandle.change)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex items-center gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-emerald-500 rounded"></div>
            <span>Bullish</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-rose-500 rounded"></div>
            <span>Bearish</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-3 bg-gradient-to-r from-emerald-500/50 to-rose-500/50 rounded"></div>
            <span>Volume</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
