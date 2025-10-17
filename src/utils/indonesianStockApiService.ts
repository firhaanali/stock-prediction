// Indonesian Stock API Service
// Replace with your actual API details

const API_KEY = 'YOUR_API_KEY_HERE'; // Replace with actual key
const API_BASE_URL = 'https://api.yourservice.com'; // Replace with actual URL

export interface IndonesianStockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  bid: number;
  ask: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  timestamp: string;
}

export interface IndonesianStockHistory {
  symbol: string;
  data: {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[];
}

export interface IndonesianNews {
  title: string;
  content: string;
  source: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  publishedAt: string;
  url: string;
}

/**
 * Fetch real-time stock quote for Indonesian stocks
 * @param symbol - Stock symbol (e.g., 'BBCA', 'BBRI')
 */
export async function fetchIndonesianStockQuote(symbol: string): Promise<IndonesianStockQuote> {
  try {
    // Remove .JK suffix if present
    const cleanSymbol = symbol.replace('.JK', '');
    
    const response = await fetch(`${API_BASE_URL}/stocks/${cleanSymbol}`, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    return {
      symbol: data.symbol || symbol,
      name: data.name || '',
      price: data.price || 0,
      change: data.change || 0,
      changePercent: data.changePercent || 0,
      volume: data.volume || 0,
      bid: data.bid || 0,
      ask: data.ask || 0,
      high: data.high || 0,
      low: data.low || 0,
      open: data.open || 0,
      previousClose: data.previousClose || 0,
      timestamp: data.timestamp || new Date().toISOString(),
    };
  } catch (error) {
    console.error('Failed to fetch Indonesian stock quote:', error);
    throw error;
  }
}

/**
 * Fetch historical data for Indonesian stocks
 * @param symbol - Stock symbol
 * @param period - Time period (1d, 5d, 1mo, 3mo, 6mo, 1y)
 */
export async function fetchIndonesianStockHistory(
  symbol: string,
  period: string = '3mo'
): Promise<IndonesianStockHistory> {
  try {
    const cleanSymbol = symbol.replace('.JK', '');
    
    const response = await fetch(
      `${API_BASE_URL}/stocks/${cleanSymbol}/history?period=${period}`,
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    return {
      symbol: cleanSymbol,
      data: data.history || [],
    };
  } catch (error) {
    console.error('Failed to fetch Indonesian stock history:', error);
    throw error;
  }
}

/**
 * Fetch Indonesian stock news
 * @param symbol - Stock symbol
 */
export async function fetchIndonesianStockNews(symbol: string): Promise<IndonesianNews[]> {
  try {
    const cleanSymbol = symbol.replace('.JK', '');
    
    const response = await fetch(
      `${API_BASE_URL}/stocks/${cleanSymbol}/news`,
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    return data.news || [];
  } catch (error) {
    console.error('Failed to fetch Indonesian stock news:', error);
    return [];
  }
}

/**
 * Fetch real-time order book for Indonesian stocks
 * @param symbol - Stock symbol
 */
export async function fetchOrderBook(symbol: string) {
  try {
    const cleanSymbol = symbol.replace('.JK', '');
    
    const response = await fetch(
      `${API_BASE_URL}/stocks/${cleanSymbol}/orderbook`,
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Failed to fetch order book:', error);
    throw error;
  }
}

/**
 * Search Indonesian stocks
 * @param query - Search query
 */
export async function searchIndonesianStocks(query: string) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/stocks/search?q=${encodeURIComponent(query)}`,
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Failed to search Indonesian stocks:', error);
    return [];
  }
}

// Export configuration checker
export function isApiConfigured(): boolean {
  return API_KEY !== 'YOUR_API_KEY_HERE' && API_BASE_URL !== 'https://api.yourservice.com';
}
