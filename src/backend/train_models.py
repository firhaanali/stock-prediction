"""
Training script for stock prediction models
"""

import yfinance as yf
import pandas as pd
import numpy as np
import logging
import argparse
from datetime import datetime, timedelta
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from models.stock_predictor import ComprehensiveStockPredictor

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def download_stock_data(symbol: str, period: str = '2y') -> pd.DataFrame:
    """Download stock data from Yahoo Finance"""
    logger.info(f"Downloading data for {symbol}...")
    
    # Add .JK for Indonesian stocks
    if not symbol.endswith('.JK'):
        symbol = f"{symbol}.JK"
    
    stock = yf.Ticker(symbol)
    df = stock.history(period=period)
    
    if df.empty:
        raise ValueError(f"No data available for {symbol}")
    
    logger.info(f"Downloaded {len(df)} data points")
    return df


def train_stock_predictor(
    symbol: str,
    period: str = '2y',
    sequence_length: int = 60,
    prediction_horizon: int = 7,
    models: list = None,
    test_size: float = 0.2,
    epochs: int = 50,
    batch_size: int = 32,
    save_dir: str = 'trained_models'
):
    """Train comprehensive stock predictor"""
    logger.info(f"\n{'='*70}")
    logger.info(f"Training Stock Predictor for {symbol}")
    logger.info(f"{'='*70}\n")
    
    # Download data
    df = download_stock_data(symbol, period)
    
    # Initialize predictor
    predictor = ComprehensiveStockPredictor(
        sequence_length=sequence_length,
        prediction_horizon=prediction_horizon,
        use_models=models
    )
    
    # Train
    try:
        performances = predictor.train(
            df,
            test_size=test_size,
            epochs=epochs,
            batch_size=batch_size
        )
        
        # Display results
        logger.info(f"\n{'='*70}")
        logger.info("Training Results Summary")
        logger.info(f"{'='*70}\n")
        
        for model_name, metrics in performances.items():
            logger.info(f"{model_name.upper()}:")
            for metric, value in metrics.items():
                logger.info(f"  {metric.upper()}: {value:.4f}")
            logger.info("")
        
        # Test prediction
        logger.info(f"\n{'='*70}")
        logger.info("Testing Predictions")
        logger.info(f"{'='*70}\n")
        
        result = predictor.predict(df, steps=7, return_individual=True)
        
        logger.info(f"Current Price: {result['current_price']:.2f}")
        logger.info(f"\nPredictions for next {prediction_horizon} days:")
        for i, (pred, conf) in enumerate(zip(result['predictions'], result['confidence'])):
            logger.info(f"Day {i+1}: {pred:.2f} (confidence: {conf:.2%})")
        
        # Feature importance
        logger.info(f"\n{'='*70}")
        logger.info("Feature Importance (Top 10)")
        logger.info(f"{'='*70}\n")
        
        feature_importance = predictor.get_feature_importance()
        for model_name, features in feature_importance.items():
            logger.info(f"\n{model_name.upper()}:")
            for feat in features[:10]:
                logger.info(f"  {feat['feature']}: {feat['importance']:.4f}")
        
        # Save models
        save_path = os.path.join(save_dir, symbol.replace('.JK', ''))
        predictor.save_models(save_path)
        logger.info(f"\nModels saved to {save_path}")
        
        return predictor, performances
        
    except Exception as e:
        logger.error(f"Error during training: {e}", exc_info=True)
        raise


def main():
    parser = argparse.ArgumentParser(description='Train stock prediction models')
    parser.add_argument('--symbol', type=str, default='BBCA', help='Stock symbol')
    parser.add_argument('--period', type=str, default='2y', help='Data period (1y, 2y, 5y)')
    parser.add_argument('--sequence-length', type=int, default=60, help='Sequence length for time series')
    parser.add_argument('--prediction-horizon', type=int, default=7, help='Days ahead to predict')
    parser.add_argument('--models', nargs='+', default=['lstm', 'gru', 'transformer', 'tree_ensemble'],
                       help='Models to use')
    parser.add_argument('--test-size', type=float, default=0.2, help='Test set size')
    parser.add_argument('--epochs', type=int, default=50, help='Training epochs')
    parser.add_argument('--batch-size', type=int, default=32, help='Batch size')
    parser.add_argument('--save-dir', type=str, default='trained_models', help='Directory to save models')
    
    args = parser.parse_args()
    
    # Train model
    predictor, performances = train_stock_predictor(
        symbol=args.symbol,
        period=args.period,
        sequence_length=args.sequence_length,
        prediction_horizon=args.prediction_horizon,
        models=args.models,
        test_size=args.test_size,
        epochs=args.epochs,
        batch_size=args.batch_size,
        save_dir=args.save_dir
    )
    
    logger.info("\nTraining completed successfully!")


if __name__ == '__main__':
    main()
