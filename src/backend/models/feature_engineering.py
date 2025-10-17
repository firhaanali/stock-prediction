"""
Feature Engineering for Stock Prediction
Comprehensive technical indicators and feature extraction
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple
import talib


class FeatureEngineer:
    """Extract and engineer features for stock prediction"""
    
    def __init__(self):
        self.feature_columns = []
        self.scaler_params = {}
    
    def add_price_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add price-based features"""
        # Returns
        df['returns'] = df['Close'].pct_change()
        df['log_returns'] = np.log(df['Close'] / df['Close'].shift(1))
        
        # Price momentum
        for period in [5, 10, 20, 50]:
            df[f'momentum_{period}'] = df['Close'] - df['Close'].shift(period)
            df[f'momentum_pct_{period}'] = df['Close'].pct_change(periods=period)
        
        # Price gaps
        df['gap'] = df['Open'] - df['Close'].shift(1)
        df['gap_pct'] = (df['Open'] - df['Close'].shift(1)) / df['Close'].shift(1)
        
        # High-Low range
        df['hl_pct'] = (df['High'] - df['Low']) / df['Low']
        df['co_pct'] = (df['Close'] - df['Open']) / df['Open']
        
        return df
    
    def add_moving_averages(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add moving average features"""
        periods = [5, 10, 20, 50, 100, 200]
        
        for period in periods:
            # Simple Moving Average
            df[f'sma_{period}'] = df['Close'].rolling(window=period).mean()
            df[f'sma_{period}_ratio'] = df['Close'] / df[f'sma_{period}']
            
            # Exponential Moving Average
            df[f'ema_{period}'] = df['Close'].ewm(span=period, adjust=False).mean()
            df[f'ema_{period}_ratio'] = df['Close'] / df[f'ema_{period}']
        
        # Golden Cross / Death Cross signals
        df['sma_50_200_cross'] = np.where(df['sma_50'] > df['sma_200'], 1, 0)
        
        return df
    
    def add_volatility_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add volatility-based features"""
        # Historical volatility
        for period in [5, 10, 20, 50]:
            df[f'volatility_{period}'] = df['returns'].rolling(window=period).std()
            df[f'volatility_{period}_annual'] = df[f'volatility_{period}'] * np.sqrt(252)
        
        # Parkinson's volatility (using High-Low)
        for period in [10, 20, 50]:
            hl_ratio = np.log(df['High'] / df['Low'])
            df[f'parkinson_vol_{period}'] = np.sqrt(
                (hl_ratio ** 2).rolling(window=period).mean() / (4 * np.log(2))
            )
        
        return df
    
    def add_bollinger_bands(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add Bollinger Bands features"""
        periods = [20, 50]
        
        for period in periods:
            sma = df['Close'].rolling(window=period).mean()
            std = df['Close'].rolling(window=period).std()
            
            df[f'bb_upper_{period}'] = sma + (std * 2)
            df[f'bb_lower_{period}'] = sma - (std * 2)
            df[f'bb_middle_{period}'] = sma
            
            # BB indicators
            df[f'bb_width_{period}'] = (df[f'bb_upper_{period}'] - df[f'bb_lower_{period}']) / df[f'bb_middle_{period}']
            df[f'bb_position_{period}'] = (df['Close'] - df[f'bb_lower_{period}']) / (df[f'bb_upper_{period}'] - df[f'bb_lower_{period}'])
        
        return df
    
    def add_rsi(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add RSI (Relative Strength Index)"""
        periods = [14, 21, 28]
        
        for period in periods:
            delta = df['Close'].diff()
            gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
            loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
            
            rs = gain / loss
            df[f'rsi_{period}'] = 100 - (100 / (1 + rs))
            
            # RSI momentum
            df[f'rsi_{period}_momentum'] = df[f'rsi_{period}'].diff()
        
        return df
    
    def add_macd(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add MACD (Moving Average Convergence Divergence)"""
        # Standard MACD (12, 26, 9)
        exp1 = df['Close'].ewm(span=12, adjust=False).mean()
        exp2 = df['Close'].ewm(span=26, adjust=False).mean()
        
        df['macd'] = exp1 - exp2
        df['macd_signal'] = df['macd'].ewm(span=9, adjust=False).mean()
        df['macd_hist'] = df['macd'] - df['macd_signal']
        
        # MACD crossover
        df['macd_cross'] = np.where(df['macd'] > df['macd_signal'], 1, 0)
        
        return df
    
    def add_stochastic(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add Stochastic Oscillator"""
        periods = [14, 21]
        
        for period in periods:
            low_min = df['Low'].rolling(window=period).min()
            high_max = df['High'].rolling(window=period).max()
            
            df[f'stoch_k_{period}'] = 100 * (df['Close'] - low_min) / (high_max - low_min)
            df[f'stoch_d_{period}'] = df[f'stoch_k_{period}'].rolling(window=3).mean()
        
        return df
    
    def add_atr(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add ATR (Average True Range)"""
        periods = [14, 21]
        
        for period in periods:
            high_low = df['High'] - df['Low']
            high_close = np.abs(df['High'] - df['Close'].shift())
            low_close = np.abs(df['Low'] - df['Close'].shift())
            
            true_range = pd.concat([high_low, high_close, low_close], axis=1).max(axis=1)
            df[f'atr_{period}'] = true_range.rolling(window=period).mean()
            df[f'atr_{period}_pct'] = df[f'atr_{period}'] / df['Close']
        
        return df
    
    def add_adx(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add ADX (Average Directional Index)"""
        period = 14
        
        high = df['High'].values
        low = df['Low'].values
        close = df['Close'].values
        
        try:
            df['adx'] = talib.ADX(high, low, close, timeperiod=period)
            df['plus_di'] = talib.PLUS_DI(high, low, close, timeperiod=period)
            df['minus_di'] = talib.MINUS_DI(high, low, close, timeperiod=period)
        except:
            # Fallback if talib not available
            df['adx'] = 50  # neutral value
            df['plus_di'] = 25
            df['minus_di'] = 25
        
        return df
    
    def add_obv(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add OBV (On-Balance Volume)"""
        df['obv'] = (np.sign(df['Close'].diff()) * df['Volume']).fillna(0).cumsum()
        df['obv_ema'] = df['obv'].ewm(span=20, adjust=False).mean()
        df['obv_ratio'] = df['obv'] / df['obv_ema']
        
        return df
    
    def add_volume_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add volume-based features"""
        # Volume moving averages
        for period in [5, 10, 20, 50]:
            df[f'volume_sma_{period}'] = df['Volume'].rolling(window=period).mean()
            df[f'volume_ratio_{period}'] = df['Volume'] / df[f'volume_sma_{period}']
        
        # Volume momentum
        df['volume_momentum'] = df['Volume'].pct_change()
        
        # Volume price trend
        df['vpt'] = df['Volume'] * df['Close'].pct_change()
        df['vpt_cumsum'] = df['vpt'].cumsum()
        
        return df
    
    def add_candlestick_patterns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add candlestick pattern features"""
        # Body size
        df['body_size'] = np.abs(df['Close'] - df['Open'])
        df['body_pct'] = df['body_size'] / df['Open']
        
        # Upper and lower shadows
        df['upper_shadow'] = df['High'] - np.maximum(df['Open'], df['Close'])
        df['lower_shadow'] = np.minimum(df['Open'], df['Close']) - df['Low']
        
        # Shadow ratios
        df['upper_shadow_ratio'] = df['upper_shadow'] / (df['High'] - df['Low'] + 1e-10)
        df['lower_shadow_ratio'] = df['lower_shadow'] / (df['High'] - df['Low'] + 1e-10)
        
        # Doji pattern (small body)
        df['is_doji'] = np.where(df['body_pct'] < 0.001, 1, 0)
        
        # Bullish/Bearish
        df['is_bullish'] = np.where(df['Close'] > df['Open'], 1, 0)
        
        return df
    
    def add_fibonacci_levels(self, df: pd.DataFrame, lookback: int = 50) -> pd.DataFrame:
        """Add Fibonacci retracement levels"""
        rolling_high = df['High'].rolling(window=lookback).max()
        rolling_low = df['Low'].rolling(window=lookback).min()
        diff = rolling_high - rolling_low
        
        # Fibonacci levels
        fib_levels = [0.236, 0.382, 0.5, 0.618, 0.786]
        for level in fib_levels:
            df[f'fib_{int(level*1000)}'] = rolling_low + (diff * level)
            df[f'price_to_fib_{int(level*1000)}'] = df['Close'] / df[f'fib_{int(level*1000)}']
        
        return df
    
    def add_lag_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add lagged features"""
        lag_periods = [1, 2, 3, 5, 10, 20]
        
        for lag in lag_periods:
            df[f'close_lag_{lag}'] = df['Close'].shift(lag)
            df[f'volume_lag_{lag}'] = df['Volume'].shift(lag)
            df[f'returns_lag_{lag}'] = df['returns'].shift(lag)
        
        return df
    
    def add_time_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add time-based features"""
        if not isinstance(df.index, pd.DatetimeIndex):
            return df
        
        df['day_of_week'] = df.index.dayofweek
        df['day_of_month'] = df.index.day
        df['week_of_year'] = df.index.isocalendar().week
        df['month'] = df.index.month
        df['quarter'] = df.index.quarter
        
        # Cyclical encoding
        df['day_sin'] = np.sin(2 * np.pi * df['day_of_week'] / 7)
        df['day_cos'] = np.cos(2 * np.pi * df['day_of_week'] / 7)
        df['month_sin'] = np.sin(2 * np.pi * df['month'] / 12)
        df['month_cos'] = np.cos(2 * np.pi * df['month'] / 12)
        
        return df
    
    def add_external_factors(self, df: pd.DataFrame, external_factors: Dict = None) -> pd.DataFrame:
        """
        Add external macro and market factors as features
        These factors provide context beyond just price/volume history
        
        Args:
            df: DataFrame with stock data
            external_factors: Dict containing external market data
        
        Features added:
            - Macro economic: BI Rate, Inflation, GDP, USD/IDR
            - Global markets: S&P 500, Nasdaq, Nikkei, Oil, Gold
            - Market sentiment: IHSG, Foreign flow, Volatility, Breadth
            - Sector performance: Relative strength vs market
        """
        if external_factors is None:
            # Default values if not provided
            external_factors = {
                'bi_rate': 6.0,
                'inflation_rate': 2.61,
                'gdp_growth': 5.05,
                'usd_idr': 15850,
                'sp500_change': 0.5,
                'nasdaq_change': 0.57,
                'nikkei_change': -0.42,
                'oil_price': 82.45,
                'gold_price': 2045.50,
                'ihsg_change': 0.63,
                'foreign_flow': 523.5,  # Billion IDR
                'market_breadth': 1.85,  # Advance/Decline ratio
                'volatility_index': 24.5,
                'sector_relative_strength': 65  # 0-100 score
            }
        
        # Macro Economic Features (normalized)
        df['bi_rate_norm'] = external_factors.get('bi_rate', 6.0) / 10.0  # Normalize to 0-1
        df['inflation_norm'] = external_factors.get('inflation_rate', 2.61) / 10.0
        df['gdp_growth_norm'] = external_factors.get('gdp_growth', 5.0) / 10.0
        df['usd_idr_norm'] = (external_factors.get('usd_idr', 15850) - 14000) / 2000  # Scale
        
        # Macro momentum (rate of change indicators)
        df['macro_supportive'] = (
            (1 if external_factors.get('bi_rate', 6.0) < 6.5 else 0) +
            (1 if external_factors.get('inflation_rate', 2.61) < 3.5 else 0) +
            (1 if external_factors.get('gdp_growth', 5.0) > 4.5 else 0)
        ) / 3.0  # 0-1 score
        
        # Global Market Features
        df['sp500_momentum'] = external_factors.get('sp500_change', 0.0) / 100.0
        df['nasdaq_momentum'] = external_factors.get('nasdaq_change', 0.0) / 100.0
        df['nikkei_momentum'] = external_factors.get('nikkei_change', 0.0) / 100.0
        
        # Global market composite score
        df['global_market_score'] = (
            df['sp500_momentum'] * 0.4 +  # US has highest weight
            df['nasdaq_momentum'] * 0.3 +
            df['nikkei_momentum'] * 0.3
        )
        
        # Commodity prices (normalized)
        df['oil_price_norm'] = (external_factors.get('oil_price', 80) - 60) / 40  # 60-100 range
        df['gold_price_norm'] = (external_factors.get('gold_price', 2000) - 1800) / 400  # 1800-2200 range
        
        # Risk-on/Risk-off indicator
        # High oil + high gold = risk-off, Low both = risk-on
        df['risk_sentiment'] = 1.0 - (df['oil_price_norm'] + df['gold_price_norm']) / 2.0
        
        # Market Sentiment Features
        df['ihsg_momentum'] = external_factors.get('ihsg_change', 0.0) / 100.0
        df['foreign_flow_norm'] = np.tanh(external_factors.get('foreign_flow', 0) / 1000.0)  # Normalize large values
        df['market_breadth_norm'] = (external_factors.get('market_breadth', 1.0) - 0.5) / 1.5  # Scale around 1.0
        df['volatility_norm'] = 1.0 - (external_factors.get('volatility_index', 25) / 100.0)  # Inverse: low vol = positive
        
        # Market sentiment composite
        df['market_sentiment_score'] = (
            df['ihsg_momentum'] * 0.3 +
            df['foreign_flow_norm'] * 0.3 +
            df['market_breadth_norm'] * 0.2 +
            df['volatility_norm'] * 0.2
        )
        
        # Sector Features
        df['sector_strength'] = external_factors.get('sector_relative_strength', 50) / 100.0
        
        # Overall external factors score (0-1)
        df['external_factors_score'] = (
            df['macro_supportive'] * 0.25 +
            np.clip(df['global_market_score'], -1, 1) * 0.5 + 0.5 * 0.25 +  # Normalize to 0-1
            np.clip(df['market_sentiment_score'], -1, 1) * 0.5 + 0.5 * 0.35 +
            df['sector_strength'] * 0.15
        )
        
        # Market regime classification
        df['bull_market'] = np.where(
            (df['global_market_score'] > 0) & (df['market_sentiment_score'] > 0), 1, 0
        )
        df['bear_market'] = np.where(
            (df['global_market_score'] < 0) & (df['market_sentiment_score'] < 0), 1, 0
        )
        df['sideways_market'] = 1 - df['bull_market'] - df['bear_market']
        
        return df
    
    def engineer_features(self, df: pd.DataFrame, external_factors: Dict = None) -> pd.DataFrame:
        """
        Apply all feature engineering including external factors
        
        Args:
            df: DataFrame with OHLCV data
            external_factors: Optional dict with macro/market data
        
        Returns:
            DataFrame with all engineered features
        """
        df = df.copy()
        
        # Ensure proper column names
        df.columns = ['Open', 'High', 'Low', 'Close', 'Volume']
        
        # Add technical features (based on price/volume history)
        df = self.add_price_features(df)
        df = self.add_moving_averages(df)
        df = self.add_volatility_features(df)
        df = self.add_bollinger_bands(df)
        df = self.add_rsi(df)
        df = self.add_macd(df)
        df = self.add_stochastic(df)
        df = self.add_atr(df)
        df = self.add_adx(df)
        df = self.add_obv(df)
        df = self.add_volume_features(df)
        df = self.add_candlestick_patterns(df)
        df = self.add_fibonacci_levels(df)
        df = self.add_lag_features(df)
        df = self.add_time_features(df)
        
        # Add external factors (NEW! Macro + Global + Sentiment)
        df = self.add_external_factors(df, external_factors)
        
        # Drop NaN values
        df = df.dropna()
        
        # Store feature columns (excluding original OHLCV)
        self.feature_columns = [col for col in df.columns if col not in ['Open', 'High', 'Low', 'Close', 'Volume']]
        
        return df
    
    def get_feature_importance_groups(self) -> Dict[str, List[str]]:
        """Group features by category for analysis"""
        groups = {
            'price': [col for col in self.feature_columns if any(x in col for x in ['momentum', 'returns', 'gap', 'ratio'])],
            'trend': [col for col in self.feature_columns if any(x in col for x in ['sma', 'ema', 'cross'])],
            'volatility': [col for col in self.feature_columns if 'volatility' in col or 'atr' in col],
            'oscillators': [col for col in self.feature_columns if any(x in col for x in ['rsi', 'stoch', 'macd'])],
            'volume': [col for col in self.feature_columns if 'volume' in col or 'obv' in col or 'vpt' in col],
            'patterns': [col for col in self.feature_columns if any(x in col for x in ['body', 'shadow', 'doji', 'bullish'])],
            'support_resistance': [col for col in self.feature_columns if 'bb' in col or 'fib' in col],
            'macro': [col for col in self.feature_columns if any(x in col for x in ['bi_rate', 'inflation', 'gdp', 'usd_idr', 'macro'])],
            'global': [col for col in self.feature_columns if any(x in col for x in ['sp500', 'nasdaq', 'nikkei', 'oil', 'gold', 'global'])],
            'sentiment': [col for col in self.feature_columns if any(x in col for x in ['ihsg', 'foreign', 'breadth', 'sentiment', 'regime'])],
            'external': [col for col in self.feature_columns if 'external' in col or 'market' in col or 'sector' in col],
        }
        return groups
