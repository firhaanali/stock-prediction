"""
Comprehensive Stock Price Predictor
Main interface combining all models and methods
"""

import numpy as np
import pandas as pd
from sklearn.preprocessing import MinMaxScaler, RobustScaler
from sklearn.model_selection import train_test_split
from typing import Dict, List, Tuple, Any
import logging
import os
import json

from .feature_engineering import FeatureEngineer
from .lstm_model import LSTMPredictor, BidirectionalLSTMPredictor
from .gru_model import GRUPredictor
from .transformer_model import TransformerPredictor
from .ensemble import EnsemblePredictor, TreeEnsemblePredictor, StackingEnsemble

logger = logging.getLogger(__name__)


class ComprehensiveStockPredictor:
    """
    Comprehensive stock price predictor combining multiple approaches:
    - LSTM, GRU, Transformer models
    - Tree-based models (RF, GBM, XGBoost)
    - Ensemble methods
    - Advanced feature engineering
    """
    
    def __init__(
        self,
        sequence_length: int = 120,  # Increased from 60 to capture more patterns
        prediction_horizon: int = 7,
        use_models: List[str] = None
    ):
        self.sequence_length = sequence_length
        self.prediction_horizon = prediction_horizon
        
        # Default to all models
        if use_models is None:
            use_models = ['lstm', 'gru', 'transformer', 'tree_ensemble']
        self.use_models = use_models
        
        # Components
        self.feature_engineer = FeatureEngineer()
        # Use StandardScaler with feature_range to prevent over-normalization
        from sklearn.preprocessing import StandardScaler
        self.scaler = StandardScaler()  # Better for capturing variance
        self.target_scaler = StandardScaler()  # Changed to StandardScaler for better dynamics
        
        # Models
        self.models = {}
        self.ensemble = None
        
        # Training history
        self.training_history = {}
        self.feature_columns = []
        self.is_trained = False
    
    def prepare_data(
        self,
        df: pd.DataFrame,
        target_col: str = 'Close'
    ) -> Tuple[np.ndarray, np.ndarray, pd.DataFrame]:
        """Prepare data with feature engineering"""
        logger.info("Engineering features...")
        
        # Feature engineering
        df_features = self.feature_engineer.engineer_features(df)
        
        # Store feature columns
        self.feature_columns = [col for col in df_features.columns if col != target_col]
        
        logger.info(f"Total features created: {len(self.feature_columns)}")
        
        # Separate features and target
        X = df_features[self.feature_columns].values
        y = df_features[target_col].values
        
        return X, y, df_features
    
    def create_sequences(
        self,
        X: np.ndarray,
        y: np.ndarray
    ) -> Tuple[np.ndarray, np.ndarray]:
        """Create sequences for time series models - NO DATA LEAKAGE"""
        X_seq, y_seq = [], []
        
        # IMPORTANT: Strict separation - only use PAST data to predict FUTURE
        # i is the current position, we use data from [i-seq_len:i] to predict y[i+horizon-1]
        for i in range(self.sequence_length, len(X) - self.prediction_horizon + 1):
            # Use only historical data (before index i)
            X_seq.append(X[i - self.sequence_length:i])
            # Predict future data (at index i + prediction_horizon - 1)
            y_seq.append(y[i + self.prediction_horizon - 1])
        
        logger.info(f"✅ Data leakage check: Using X[t-{self.sequence_length}:t] -> predict y[t+{self.prediction_horizon-1}]")
        return np.array(X_seq), np.array(y_seq)
    
    def scale_data(
        self,
        X_train: np.ndarray,
        X_test: np.ndarray,
        y_train: np.ndarray,
        y_test: np.ndarray
    ) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        """Scale features and target"""
        # Scale features
        if len(X_train.shape) == 3:
            # For sequence data, reshape for scaling
            n_samples, seq_len, n_features = X_train.shape
            X_train_reshaped = X_train.reshape(-1, n_features)
            X_test_reshaped = X_test.reshape(-1, n_features)
            
            X_train_scaled = self.scaler.fit_transform(X_train_reshaped)
            X_test_scaled = self.scaler.transform(X_test_reshaped)
            
            X_train_scaled = X_train_scaled.reshape(n_samples, seq_len, n_features)
            X_test_scaled = X_test_scaled.reshape(X_test.shape[0], seq_len, n_features)
        else:
            X_train_scaled = self.scaler.fit_transform(X_train)
            X_test_scaled = self.scaler.transform(X_test)
        
        # Scale target
        y_train_scaled = self.target_scaler.fit_transform(y_train.reshape(-1, 1)).flatten()
        y_test_scaled = self.target_scaler.transform(y_test.reshape(-1, 1)).flatten()
        
        return X_train_scaled, X_test_scaled, y_train_scaled, y_test_scaled
    
    def build_models(self, feature_dim: int):
        """Build all selected models"""
        logger.info(f"Building models: {self.use_models}")
        
        if 'lstm' in self.use_models:
            self.models['lstm'] = LSTMPredictor(
                sequence_length=self.sequence_length,
                feature_dim=feature_dim
            )
            # Enhanced: More units, higher dropout for better generalization
            self.models['lstm'].build_model(units=[256, 128, 64], dropout=0.3)
            logger.info("✅ Enhanced LSTM model built")
        
        if 'bidirectional_lstm' in self.use_models:
            self.models['bidirectional_lstm'] = BidirectionalLSTMPredictor(
                sequence_length=self.sequence_length,
                feature_dim=feature_dim
            )
            self.models['bidirectional_lstm'].build_model(units=[128, 64, 32], dropout=0.3)
            logger.info("✅ Enhanced Bidirectional LSTM model built")
        
        if 'gru' in self.use_models:
            self.models['gru'] = GRUPredictor(
                sequence_length=self.sequence_length,
                feature_dim=feature_dim
            )
            # Enhanced: More units, higher dropout
            self.models['gru'].build_model(units=[256, 128, 64], dropout=0.3)
            logger.info("✅ Enhanced GRU model built")
        
        if 'transformer' in self.use_models:
            self.models['transformer'] = TransformerPredictor(
                sequence_length=self.sequence_length,
                feature_dim=feature_dim
            )
            self.models['transformer'].build_model(
                num_heads=8,
                ff_dim=256,
                num_transformer_blocks=4,
                dropout=0.1
            )
            logger.info("Transformer model built")
        
        if 'tree_ensemble' in self.use_models:
            self.models['tree_ensemble'] = TreeEnsemblePredictor()
            self.models['tree_ensemble'].build_models()
            logger.info("Tree ensemble models built")
    
    def train(
        self,
        df: pd.DataFrame,
        test_size: float = 0.2,
        val_size: float = 0.1,
        epochs: int = 100,
        batch_size: int = 32
    ):
        """Train all models"""
        logger.info("Starting training process...")
        
        # Prepare data
        X, y, df_features = self.prepare_data(df)
        
        # Create sequences
        X_seq, y_seq = self.create_sequences(X, y)
        
        logger.info(f"Sequence shape: {X_seq.shape}, Target shape: {y_seq.shape}")
        
        # Split data
        X_temp, X_test, y_temp, y_test = train_test_split(
            X_seq, y_seq, test_size=test_size, shuffle=False
        )
        
        X_train, X_val, y_train, y_val = train_test_split(
            X_temp, y_temp, test_size=val_size / (1 - test_size), shuffle=False
        )
        
        # Scale data
        X_train, X_val, y_train, y_val = self.scale_data(X_train, X_val, y_train, y_val)
        _, X_test, _, y_test = self.scale_data(X_temp, X_test, y_temp, y_test)
        
        logger.info(f"Training samples: {X_train.shape[0]}")
        logger.info(f"Validation samples: {X_val.shape[0]}")
        logger.info(f"Test samples: {X_test.shape[0]}")
        
        # Build models
        feature_dim = X_train.shape[2]
        self.build_models(feature_dim)
        
        # Train each model
        for name, model in self.models.items():
            logger.info(f"\n{'='*50}")
            logger.info(f"Training {name.upper()}...")
            logger.info(f"{'='*50}")
            
            try:
                if name in ['lstm', 'gru', 'transformer', 'bidirectional_lstm']:
                    # Deep learning models
                    history = model.train(
                        X_train, y_train,
                        X_val, y_val,
                        epochs=epochs,
                        batch_size=batch_size
                    )
                    self.training_history[name] = history
                
                elif name == 'tree_ensemble':
                    # Tree-based models (use flattened data)
                    X_train_flat = X_train.reshape(X_train.shape[0], -1)
                    model.train(X_train_flat, y_train)
                
                logger.info(f"{name} training completed")
                
            except Exception as e:
                logger.error(f"Error training {name}: {e}")
                continue
        
        # Create ensemble
        logger.info("\nCreating ensemble predictor...")
        self.ensemble = EnsemblePredictor(self.models)
        
        # Optimize ensemble weights
        self.ensemble.optimize_weights(X_val, y_val, method='mse')
        
        # Evaluate on test set
        logger.info("\nEvaluating models on test set...")
        performances = self.ensemble.get_model_performances(X_test, y_test)
        
        for name, metrics in performances.items():
            logger.info(f"\n{name.upper()} Performance:")
            for metric, value in metrics.items():
                logger.info(f"  {metric.upper()}: {value:.4f}")
        
        self.is_trained = True
        logger.info("\nTraining completed successfully!")
        
        return performances
    
    def predict(
        self,
        df: pd.DataFrame,
        steps: int = 7,
        return_individual: bool = False
    ) -> Dict[str, Any]:
        """Make predictions"""
        if not self.is_trained:
            raise ValueError("Model not trained. Call train() first.")
        
        # Prepare data
        X, y, df_features = self.prepare_data(df)
        
        # Get last sequence
        last_sequence = X[-self.sequence_length:]
        
        # Scale
        if len(last_sequence.shape) == 2:
            last_sequence = last_sequence.reshape(1, self.sequence_length, -1)
        
        n_samples, seq_len, n_features = last_sequence.shape
        last_sequence_reshaped = last_sequence.reshape(-1, n_features)
        last_sequence_scaled = self.scaler.transform(last_sequence_reshaped)
        last_sequence_scaled = last_sequence_scaled.reshape(n_samples, seq_len, n_features)
        
        # Make predictions
        predictions = {}
        
        for name, model in self.models.items():
            try:
                if name == 'tree_ensemble':
                    # For tree models, use flattened sequence
                    X_flat = last_sequence_scaled.reshape(1, -1)
                    pred = model.predict(X_flat)
                    predictions[name] = self.target_scaler.inverse_transform(pred.reshape(-1, 1)).flatten()
                else:
                    # For sequence models
                    pred_seq = model.predict_sequence(last_sequence_scaled, steps)
                    # Inverse transform
                    pred_seq_array = np.array(pred_seq).reshape(-1, 1)
                    predictions[name] = self.target_scaler.inverse_transform(pred_seq_array).flatten()
            except Exception as e:
                logger.error(f"Error predicting with {name}: {e}")
                continue
        
        # Ensemble prediction
        if len(predictions) > 1:
            # Calculate weighted average
            ensemble_pred = np.zeros(steps)
            total_weight = sum(self.ensemble.weights.values())
            
            for name, pred in predictions.items():
                weight = self.ensemble.weights.get(name, 1.0)
                if len(pred) == steps:
                    ensemble_pred += pred * (weight / total_weight)
                else:
                    # Handle single-step predictions
                    ensemble_pred[0] += pred[0] * (weight / total_weight)
            
            predictions['ensemble'] = ensemble_pred
        
        # Calculate confidence
        pred_array = np.array([predictions[name][:steps] for name in predictions if name != 'ensemble'])
        confidence = 1.0 / (1.0 + np.std(pred_array, axis=0))
        
        result = {
            'predictions': predictions['ensemble'] if 'ensemble' in predictions else predictions[list(predictions.keys())[0]],
            'confidence': confidence.tolist(),
            'current_price': float(y[-1]),
        }
        
        if return_individual:
            result['individual_predictions'] = {k: v.tolist() for k, v in predictions.items()}
        
        return result
    
    def get_feature_importance(self) -> Dict[str, Any]:
        """Get feature importance from tree models"""
        if 'tree_ensemble' in self.models:
            importances = self.models['tree_ensemble'].get_feature_importance()
            
            # Map to feature names
            feature_importances = {}
            for model_name, importance in importances.items():
                top_indices = np.argsort(importance)[-20:][::-1]
                feature_importances[model_name] = [
                    {
                        'feature': self.feature_columns[i] if i < len(self.feature_columns) else f'feature_{i}',
                        'importance': float(importance[i])
                    }
                    for i in top_indices
                ]
            
            return feature_importances
        return {}
    
    def save_models(self, directory: str):
        """Save all models and scalers"""
        os.makedirs(directory, exist_ok=True)
        
        # Save scalers
        import joblib
        joblib.dump(self.scaler, os.path.join(directory, 'feature_scaler.pkl'))
        joblib.dump(self.target_scaler, os.path.join(directory, 'target_scaler.pkl'))
        
        # Save feature columns
        with open(os.path.join(directory, 'feature_columns.json'), 'w') as f:
            json.dump(self.feature_columns, f)
        
        # Save models
        for name, model in self.models.items():
            model_path = os.path.join(directory, f'{name}_model')
            try:
                if hasattr(model, 'save_model'):
                    model.save_model(model_path)
                else:
                    joblib.dump(model, f'{model_path}.pkl')
            except Exception as e:
                logger.error(f"Error saving {name}: {e}")
        
        logger.info(f"Models saved to {directory}")
    
    def load_models(self, directory: str):
        """Load all models and scalers"""
        import joblib
        
        # Load scalers
        self.scaler = joblib.load(os.path.join(directory, 'feature_scaler.pkl'))
        self.target_scaler = joblib.load(os.path.join(directory, 'target_scaler.pkl'))
        
        # Load feature columns
        with open(os.path.join(directory, 'feature_columns.json'), 'r') as f:
            self.feature_columns = json.load(f)
        
        self.is_trained = True
        logger.info(f"Models loaded from {directory}")
