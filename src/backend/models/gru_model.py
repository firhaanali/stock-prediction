"""
GRU Model for Stock Price Prediction
"""

import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from typing import Tuple, List
import logging

logger = logging.getLogger(__name__)


class GRUPredictor:
    """GRU-based stock price predictor"""
    
    def __init__(self, sequence_length: int = 60, feature_dim: int = None):
        self.sequence_length = sequence_length
        self.feature_dim = feature_dim
        self.model = None
        self.history = None
    
    def build_model(self, units: List[int] = [256, 128, 64], dropout: float = 0.3) -> keras.Model:
        """Build GRU model architecture - Enhanced for dynamic predictions"""
        model = keras.Sequential([
            # First GRU layer - More capacity
            layers.GRU(
                units[0],
                return_sequences=True,
                input_shape=(self.sequence_length, self.feature_dim),
                kernel_regularizer=keras.regularizers.l1_l2(l1=0.001, l2=0.001),
                recurrent_dropout=0.1
            ),
            layers.Dropout(dropout),
            layers.LayerNormalization(),
            
            # Second GRU layer
            layers.GRU(
                units[1],
                return_sequences=True,
                kernel_regularizer=keras.regularizers.l1_l2(l1=0.001, l2=0.001),
                recurrent_dropout=0.1
            ),
            layers.Dropout(dropout),
            layers.LayerNormalization(),
            
            # Third GRU layer
            layers.GRU(
                units[2],
                return_sequences=False,
                kernel_regularizer=keras.regularizers.l1_l2(l1=0.001, l2=0.001),
                recurrent_dropout=0.1
            ),
            layers.Dropout(dropout),
            layers.LayerNormalization(),
            
            # Dense layers with swish activation
            layers.Dense(128, activation='swish', kernel_regularizer=keras.regularizers.l2(0.001)),
            layers.Dropout(dropout / 2),
            layers.Dense(64, activation='swish', kernel_regularizer=keras.regularizers.l2(0.001)),
            layers.Dropout(dropout / 2),
            layers.Dense(32, activation='swish', kernel_regularizer=keras.regularizers.l2(0.001)),
            
            # Output layer
            layers.Dense(1, activation='linear')
        ])
        
        # Compile with Huber loss for better dynamics
        model.compile(
            optimizer=keras.optimizers.AdamW(
                learning_rate=0.001,
                weight_decay=0.0001
            ),
            loss=keras.losses.Huber(delta=1.0),
            metrics=[
                'mae',
                keras.metrics.MeanSquaredError(name='mse'),
                keras.metrics.RootMeanSquaredError(name='rmse')
            ]
        )
        
        self.model = model
        logger.info(f"✅ GRU model built with {model.count_params():,} parameters")
        return model
    
    def train(
        self,
        X_train: np.ndarray,
        y_train: np.ndarray,
        X_val: np.ndarray,
        y_val: np.ndarray,
        epochs: int = 100,
        batch_size: int = 32
    ) -> keras.callbacks.History:
        """Train GRU model"""
        if self.model is None:
            raise ValueError("Model not built. Call build_model() first.")
        
        # Callbacks
        early_stopping = keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=15,
            restore_best_weights=True,
            verbose=1
        )
        
        reduce_lr = keras.callbacks.ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.5,
            patience=7,
            min_lr=1e-7,
            verbose=1
        )
        
        # Train model
        self.history = self.model.fit(
            X_train, y_train,
            validation_data=(X_val, y_val),
            epochs=epochs,
            batch_size=batch_size,
            callbacks=[early_stopping, reduce_lr],
            verbose=1
        )
        
        return self.history
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Make predictions"""
        if self.model is None:
            raise ValueError("Model not trained.")
        
        return self.model.predict(X, verbose=0)
    
    def predict_sequence(
        self,
        initial_sequence: np.ndarray,
        steps: int
    ) -> List[float]:
        """Predict multiple steps ahead"""
        predictions = []
        current_sequence = initial_sequence.copy()
        
        for _ in range(steps):
            next_pred = self.predict(current_sequence.reshape(1, self.sequence_length, self.feature_dim))
            predictions.append(next_pred[0, 0])
            
            new_row = current_sequence[0, -1, :].copy()
            new_row[0] = next_pred[0, 0]
            
            current_sequence = np.roll(current_sequence, -1, axis=1)
            current_sequence[0, -1, :] = new_row
        
        return predictions
    
    def save_model(self, filepath: str):
        """Save model to file"""
        if self.model is not None:
            self.model.save(filepath)
            logger.info(f"Model saved to {filepath}")
    
    def load_model(self, filepath: str):
        """Load model from file"""
        self.model = keras.models.load_model(filepath)
        logger.info(f"Model loaded from {filepath}")
