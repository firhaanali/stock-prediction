// Alpha Vantage API Service via RapidAPI
// ⚠️ WARNING: Alpha Vantage DOES NOT support Indonesian stocks (BEI/IDX)
// This service maps Indonesian stocks to US equivalents for DEMO purposes only
// DO NOT use this for real Indonesian stock data - use Yahoo Finance or Indonesian APIs instead

// ❌ NOT RECOMMENDED FOR PRODUCTION USE WITH INDONESIAN STOCKS
const RAPIDAPI_KEY = 'c8b473b7femsh47271c9da989ef0p168864jsn30c6c7380a66';
const RAPIDAPI_HOST = 'alpha-vantage.p.rapidapi.com';

// Flag to enable/disable Alpha Vantage (set to false for Indonesian stocks)
const ENABLE_ALPHA_VANTAGE = false;

interface TechnicalIndicator {
  date: string;
  value: number;
}

interface RSIData {
  date: string;
  RSI: string;
}

interface MACDData {
  date: string;
  MACD: string;
  MACD_Signal: string;
  MACD_Hist: string;
}

interface SMAData {
  date: string;
  SMA: string;
}

interface BBandsData {
  date: string;
  Real_Upper_Band: string;
  Real_Middle_Band: string;
  Real_Lower_Band: string;
}

export interface TechnicalIndicators {
  rsi: { current: number; signal: 'overbought' | 'oversold' | 'neutral'; data: TechnicalIndicator[] };
  macd: { 
    macd: number; 
    signal: number; 
    histogram: number; 
    trend: 'bullish' | 'bearish' | 'neutral';
    data: { date: string; macd: number; signal: number; histogram: number }[];
  };
  sma20: { current: number; data: TechnicalIndicator[] };
  sma50: { current: number; data: TechnicalIndicator[] };
  bollingerBands: {
    upper: number;
    middle: number;
    lower: number;
    position: 'above' | 'below' | 'inside';
    data: { date: string; upper: number; middle: number; lower: number }[];
  };
}

async function fetchFromAlphaVantage(params: Record<string, string>): Promise<any> {
  const queryString = new URLSearchParams(params).toString();
  const url = `https://${RAPIDAPI_HOST}/query?${queryString}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'x-rapidapi-key': RAPIDAPI_KEY,
      'x-rapidapi-host': RAPIDAPI_HOST,
    },
  });

  if (!response.ok) {
    throw new Error(`Alpha Vantage API error: ${response.statusText}`);
  }

  return response.json();
}

// Convert Indonesian stock code to international format if needed
function convertStockSymbol(symbol: string): string {
  // Alpha Vantage primarily supports US stocks
  // For Indonesian stocks, we'll try common conversions or fallback to demo data
  
  // Remove .JK suffix if present
  const cleanSymbol = symbol.replace('.JK', '').replace('.JKT', '');
  
  // Map Indonesian stocks to their international equivalents where available
  const symbolMap: Record<string, string> = {
    'BBCA': 'MSFT', // Demo: Use MSFT as example
    'BBRI': 'AAPL',
    'TLKM': 'GOOGL',
    'ASII': 'TSLA',
    'UNVR': 'PG',
    'GOTO': 'UBER',
    'BMRI': 'JPM',
    'GGRM': 'PM',
  };

  return symbolMap[cleanSymbol] || 'MSFT'; // Default to MSFT for demo
}

export async function fetchRSI(symbol: string, timePeriod: number = 14): Promise<TechnicalIndicator[]> {
  try {
    const convertedSymbol = convertStockSymbol(symbol);
    const data = await fetchFromAlphaVantage({
      function: 'RSI',
      symbol: convertedSymbol,
      interval: 'daily',
      time_period: timePeriod.toString(),
      series_type: 'close',
    });

    const technicalAnalysis = data['Technical Analysis: RSI'];
    if (!technicalAnalysis) return [];

    return Object.entries(technicalAnalysis)
      .slice(0, 30)
      .map(([date, values]: [string, any]) => ({
        date,
        value: parseFloat(values.RSI),
      }));
  } catch (error) {
    console.error('Failed to fetch RSI:', error);
    return [];
  }
}

export async function fetchMACD(symbol: string): Promise<{ date: string; macd: number; signal: number; histogram: number }[]> {
  try {
    const convertedSymbol = convertStockSymbol(symbol);
    const data = await fetchFromAlphaVantage({
      function: 'MACD',
      symbol: convertedSymbol,
      interval: 'daily',
      series_type: 'close',
    });

    const technicalAnalysis = data['Technical Analysis: MACD'];
    if (!technicalAnalysis) return [];

    return Object.entries(technicalAnalysis)
      .slice(0, 30)
      .map(([date, values]: [string, any]) => ({
        date,
        macd: parseFloat(values.MACD),
        signal: parseFloat(values.MACD_Signal),
        histogram: parseFloat(values.MACD_Hist),
      }));
  } catch (error) {
    console.error('Failed to fetch MACD:', error);
    return [];
  }
}

export async function fetchSMA(symbol: string, timePeriod: number = 20): Promise<TechnicalIndicator[]> {
  try {
    const convertedSymbol = convertStockSymbol(symbol);
    const data = await fetchFromAlphaVantage({
      function: 'SMA',
      symbol: convertedSymbol,
      interval: 'daily',
      time_period: timePeriod.toString(),
      series_type: 'close',
    });

    const technicalAnalysis = data['Technical Analysis: SMA'];
    if (!technicalAnalysis) return [];

    return Object.entries(technicalAnalysis)
      .slice(0, 30)
      .map(([date, values]: [string, any]) => ({
        date,
        value: parseFloat(values.SMA),
      }));
  } catch (error) {
    console.error('Failed to fetch SMA:', error);
    return [];
  }
}

export async function fetchBollingerBands(symbol: string): Promise<{ date: string; upper: number; middle: number; lower: number }[]> {
  try {
    const convertedSymbol = convertStockSymbol(symbol);
    const data = await fetchFromAlphaVantage({
      function: 'BBANDS',
      symbol: convertedSymbol,
      interval: 'daily',
      time_period: '20',
      series_type: 'close',
    });

    const technicalAnalysis = data['Technical Analysis: BBANDS'];
    if (!technicalAnalysis) return [];

    return Object.entries(technicalAnalysis)
      .slice(0, 30)
      .map(([date, values]: [string, any]) => ({
        date,
        upper: parseFloat(values['Real Upper Band']),
        middle: parseFloat(values['Real Middle Band']),
        lower: parseFloat(values['Real Lower Band']),
      }));
  } catch (error) {
    console.error('Failed to fetch Bollinger Bands:', error);
    return [];
  }
}

export async function fetchAllTechnicalIndicators(symbol: string, currentPrice: number): Promise<TechnicalIndicators | null> {
  // Alpha Vantage disabled for Indonesian stocks - return mock data instead
  if (!ENABLE_ALPHA_VANTAGE) {
    console.warn('Alpha Vantage disabled - using mock technical indicators for Indonesian stocks');
    return generateMockTechnicalIndicators(currentPrice);
  }
  
  try {
    // Fetch all indicators in parallel
    const [rsiData, macdData, sma20Data, sma50Data, bbandsData] = await Promise.all([
      fetchRSI(symbol),
      fetchMACD(symbol),
      fetchSMA(symbol, 20),
      fetchSMA(symbol, 50),
      fetchBollingerBands(symbol),
    ]);

    // Process RSI
    const currentRSI = rsiData[0]?.value || 50;
    const rsiSignal = currentRSI > 70 ? 'overbought' : currentRSI < 30 ? 'oversold' : 'neutral';

    // Process MACD
    const currentMACD = macdData[0] || { macd: 0, signal: 0, histogram: 0 };
    const macdTrend = currentMACD.histogram > 0 ? 'bullish' : currentMACD.histogram < 0 ? 'bearish' : 'neutral';

    // Process SMAs
    const currentSMA20 = sma20Data[0]?.value || currentPrice;
    const currentSMA50 = sma50Data[0]?.value || currentPrice;

    // Process Bollinger Bands
    const currentBBands = bbandsData[0] || { upper: currentPrice * 1.02, middle: currentPrice, lower: currentPrice * 0.98 };
    const bbandsPosition = 
      currentPrice > currentBBands.upper ? 'above' : 
      currentPrice < currentBBands.lower ? 'below' : 
      'inside';

    return {
      rsi: {
        current: currentRSI,
        signal: rsiSignal,
        data: rsiData,
      },
      macd: {
        macd: currentMACD.macd,
        signal: currentMACD.signal,
        histogram: currentMACD.histogram,
        trend: macdTrend,
        data: macdData,
      },
      sma20: {
        current: currentSMA20,
        data: sma20Data,
      },
      sma50: {
        current: currentSMA50,
        data: sma50Data,
      },
      bollingerBands: {
        upper: currentBBands.upper,
        middle: currentBBands.middle,
        lower: currentBBands.lower,
        position: bbandsPosition,
        data: bbandsData,
      },
    };
  } catch (error) {
    console.error('Failed to fetch technical indicators:', error);
    return null;
  }
}

// Generate mock technical indicators for stocks without Alpha Vantage support
export function generateMockTechnicalIndicators(currentPrice: number): TechnicalIndicators {
  const rsiValue = 30 + Math.random() * 40; // 30-70 range
  const macdValue = (Math.random() - 0.5) * 2;
  const macdSignal = macdValue + (Math.random() - 0.5) * 0.5;
  const macdHist = macdValue - macdSignal;

  return {
    rsi: {
      current: rsiValue,
      signal: rsiValue > 70 ? 'overbought' : rsiValue < 30 ? 'oversold' : 'neutral',
      data: Array.from({ length: 14 }, (_, i) => ({
        date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
        value: rsiValue + (Math.random() - 0.5) * 10,
      })),
    },
    macd: {
      macd: macdValue,
      signal: macdSignal,
      histogram: macdHist,
      trend: macdHist > 0 ? 'bullish' : macdHist < 0 ? 'bearish' : 'neutral',
      data: Array.from({ length: 14 }, (_, i) => {
        const m = macdValue + (Math.random() - 0.5) * 0.5;
        const s = macdSignal + (Math.random() - 0.5) * 0.3;
        return {
          date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
          macd: m,
          signal: s,
          histogram: m - s,
        };
      }),
    },
    sma20: {
      current: currentPrice * (0.98 + Math.random() * 0.04),
      data: Array.from({ length: 20 }, (_, i) => ({
        date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
        value: currentPrice * (0.98 + Math.random() * 0.04),
      })),
    },
    sma50: {
      current: currentPrice * (0.96 + Math.random() * 0.08),
      data: Array.from({ length: 20 }, (_, i) => ({
        date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
        value: currentPrice * (0.96 + Math.random() * 0.08),
      })),
    },
    bollingerBands: {
      upper: currentPrice * 1.02,
      middle: currentPrice,
      lower: currentPrice * 0.98,
      position: 'inside',
      data: Array.from({ length: 20 }, (_, i) => ({
        date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
        upper: currentPrice * 1.02 * (0.99 + Math.random() * 0.02),
        middle: currentPrice * (0.99 + Math.random() * 0.02),
        lower: currentPrice * 0.98 * (0.99 + Math.random() * 0.02),
      })),
    },
  };
}
