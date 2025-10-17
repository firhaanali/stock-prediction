/**
 * Backend Connection Service
 * Connects frontend to local Python backend for real ML predictions
 * 
 * Usage:
 * 1. Start Python backend: cd backend && python app.py
 * 2. Backend runs on http://localhost:5001
 * 3. Frontend automatically connects and uses real predictions
 */

// Backend configuration with safe env access
const initializeBackendUrl = (): string => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_URL) {
      return import.meta.env.VITE_BACKEND_URL;
    }
  } catch (e) {
    // Env not available, use default
  }
  return 'http://localhost:5001';
};

const BACKEND_URL = initializeBackendUrl();
const BACKEND_TIMEOUT = 10000; // 10 seconds

interface BackendHealthResponse {
  status: string;
  message: string;
  version?: string;
  models_loaded?: boolean;
}

interface BackendPredictionRequest {
  symbol: string;
  period: number; // days ahead to predict
  model?: 'lstm' | 'gru' | 'transformer' | 'ensemble';
}

interface BackendPredictionResponse {
  symbol: string;
  currentPrice: number;
  predictions: {
    lstm: {
      price: number;
      change: number;
      changePercent: number;
      confidence: number;
    };
    gru: {
      price: number;
      change: number;
      changePercent: number;
      confidence: number;
    };
    transformer: {
      price: number;
      change: number;
      changePercent: number;
      confidence: number;
    };
    ensemble: {
      price: number;
      change: number;
      changePercent: number;
      confidence: number;
      signal: 'BUY' | 'SELL' | 'HOLD';
    };
  };
  externalFactors: {
    biRate: number;
    inflationRate: number;
    ihsgIndex: number;
    usdIdr: number;
  };
  technicalIndicators: {
    rsi: number;
    macd: number;
    movingAverage: number;
    volatility: number;
  };
  timestamp: string;
}

/**
 * Backend connection status
 */
let backendConnected = false;
let lastHealthCheck = 0;
const HEALTH_CHECK_INTERVAL = 30000; // 30 seconds

/**
 * Check if backend is running and healthy
 */
export async function checkBackendHealth(): Promise<boolean> {
  // Use cached result if recent
  if (Date.now() - lastHealthCheck < HEALTH_CHECK_INTERVAL) {
    return backendConnected;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${BACKEND_URL}/health`, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data: BackendHealthResponse = await response.json();
      backendConnected = data.status === 'healthy';
      lastHealthCheck = Date.now();
      
      if (backendConnected) {
        console.log('✅ Backend connected:', data.message);
      }
      
      return backendConnected;
    }

    backendConnected = false;
    return false;
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      console.warn('⚠️ Backend health check timeout');
    } else {
      console.warn('⚠️ Backend not available:', error);
    }
    backendConnected = false;
    lastHealthCheck = Date.now();
    return false;
  }
}

/**
 * Get prediction from backend
 */
export async function getBackendPrediction(
  symbol: string,
  period: number = 7,
  model: 'lstm' | 'gru' | 'transformer' | 'ensemble' = 'ensemble'
): Promise<BackendPredictionResponse | null> {
  try {
    // Check if backend is available
    const isHealthy = await checkBackendHealth();
    if (!isHealthy) {
      console.warn('Backend not available, using fallback predictions');
      return null;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), BACKEND_TIMEOUT);

    const response = await fetch(`${BACKEND_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        symbol,
        period,
        model,
      } as BackendPredictionRequest),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Backend responded with status ${response.status}`);
    }

    const data: BackendPredictionResponse = await response.json();
    console.log(`✅ Got real prediction from backend for ${symbol}`);
    
    return data;
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      console.error('Backend prediction timeout');
    } else {
      console.error('Failed to get backend prediction:', error);
    }
    return null;
  }
}

/**
 * Train models for a specific stock (async)
 */
export async function trainStockModel(
  symbol: string,
  modelType: 'lstm' | 'gru' | 'transformer' | 'all' = 'all'
): Promise<{ success: boolean; message: string }> {
  try {
    const isHealthy = await checkBackendHealth();
    if (!isHealthy) {
      return {
        success: false,
        message: 'Backend not available',
      };
    }

    const response = await fetch(`${BACKEND_URL}/api/train`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        symbol,
        model_type: modelType,
      }),
    });

    if (!response.ok) {
      throw new Error(`Training request failed with status ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      message: data.message || 'Training started',
    };
  } catch (error) {
    console.error('Failed to start training:', error);
    return {
      success: false,
      message: `Training failed: ${error}`,
    };
  }
}

/**
 * Get historical data from backend
 */
export async function getHistoricalData(
  symbol: string,
  period: '1M' | '3M' | '6M' | '1Y' | '5Y' = '1Y'
): Promise<any[]> {
  try {
    const isHealthy = await checkBackendHealth();
    if (!isHealthy) {
      return [];
    }

    const response = await fetch(
      `${BACKEND_URL}/api/historical?symbol=${symbol}&period=${period}`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch historical data`);
    }

    const data = await response.json();
    return data.historical_data || [];
  } catch (error) {
    console.error('Failed to get historical data:', error);
    return [];
  }
}

/**
 * Get model performance metrics from backend
 */
export async function getModelMetrics(
  symbol?: string
): Promise<any> {
  try {
    const isHealthy = await checkBackendHealth();
    if (!isHealthy) {
      return null;
    }

    const url = symbol
      ? `${BACKEND_URL}/api/metrics?symbol=${symbol}`
      : `${BACKEND_URL}/api/metrics`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch model metrics`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to get model metrics:', error);
    return null;
  }
}

/**
 * Initialize backend connection on app start
 */
export async function initializeBackendConnection(): Promise<void> {
  console.log('🔄 Checking backend connection...');
  
  const isConnected = await checkBackendHealth();
  
  if (isConnected) {
    console.log('✅ Backend connected successfully!');
    console.log('📡 Using real ML predictions from Python backend');
  } else {
    console.log('⚠️ Backend not available - using algorithmic predictions');
    console.log('💡 To use real ML predictions:');
    console.log('   1. cd backend');
    console.log('   2. pip install -r requirements.txt');
    console.log('   3. python app.py');
    console.log('   4. Backend will run on http://localhost:5001');
  }
}

/**
 * Check if backend is connected
 */
export function isBackendConnected(): boolean {
  return backendConnected;
}

/**
 * Get backend URL
 */
export function getBackendUrl(): string {
  return BACKEND_URL;
}

/**
 * Force backend reconnection
 */
export async function reconnectBackend(): Promise<boolean> {
  lastHealthCheck = 0; // Force fresh health check
  return await checkBackendHealth();
}
