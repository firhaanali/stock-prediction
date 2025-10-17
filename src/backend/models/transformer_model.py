"""
Transformer Model for Stock Price Prediction
Using attention mechanism for time series forecasting
"""

import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from typing import List
import logging

logger = logging.getLogger(__name__)


class TransformerBlock(layers.Layer):
    """Transformer block with multi-head attention"""
    
    def __init__(self, embed_dim, num_heads, ff_dim, rate=0.1):
        super(TransformerBlock, self).__init__()
        self.att = layers.MultiHeadAttention(num_heads=num_heads, key_dim=embed_dim)
        self.ffn = keras.Sequential([
            layers.Dense(ff_dim, activation="relu"),
            layers.Dense(embed_dim),
        ])
        self.layernorm1 = layers.LayerNormalization(epsilon=1e-6)
        self.layernorm2 = layers.LayerNormalization(epsilon=1e-6)
        self.dropout1 = layers.Dropout(rate)
        self.dropout2 = layers.Dropout(rate)
    
    def call(self, inputs, training):
        attn_output = self.att(inputs, inputs)
        attn_output = self.dropout1(attn_output, training=training)
        out1 = self.layernorm1(inputs + attn_output)
        ffn_output = self.ffn(out1)
        ffn_output = self.dropout2(ffn_output, training=training)
        return self.layernorm2(out1 + ffn_output)


class PositionalEncoding(layers.Layer):
    """Positional encoding for transformer"""
    
    def __init__(self, sequence_length, embed_dim):
        super(PositionalEncoding, self).__init__()
        self.sequence_length = sequence_length
        self.embed_dim = embed_dim
        self.pos_encoding = self.positional_encoding()
    
    def get_angles(self, position, i):
        angles = 1 / np.power(10000, (2 * (i // 2)) / np.float32(self.embed_dim))
        return position * angles
    
    def positional_encoding(self):
        angle_rads = self.get_angles(
            np.arange(self.sequence_length)[:, np.newaxis],
            np.arange(self.embed_dim)[np.newaxis, :]
        )
        
        # Apply sin to even indices
        angle_rads[:, 0::2] = np.sin(angle_rads[:, 0::2])
        
        # Apply cos to odd indices
        angle_rads[:, 1::2] = np.cos(angle_rads[:, 1::2])
        
        pos_encoding = angle_rads[np.newaxis, ...]
        return tf.cast(pos_encoding, dtype=tf.float32)
    
    def call(self, inputs):
        return inputs + self.pos_encoding[:, :tf.shape(inputs)[1], :]


class TransformerPredictor:
    """Transformer-based stock price predictor"""
    
    def __init__(self, sequence_length: int = 60, feature_dim: int = None):
        self.sequence_length = sequence_length
        self.feature_dim = feature_dim
        self.model = None
        self.history = None
    
    def build_model(
        self,
        num_heads: int = 8,
        ff_dim: int = 256,
        num_transformer_blocks: int = 4,
        dropout: float = 0.1
    ) -> keras.Model:
        """Build Transformer model architecture"""
        
        inputs = layers.Input(shape=(self.sequence_length, self.feature_dim))
        
        # Project input features to embed_dim
        embed_dim = 128
        x = layers.Dense(embed_dim)(inputs)
        
        # Add positional encoding
        x = PositionalEncoding(self.sequence_length, embed_dim)(x)
        
        # Stack transformer blocks
        for _ in range(num_transformer_blocks):
            x = TransformerBlock(embed_dim, num_heads, ff_dim, dropout)(x)
        
        # Global average pooling
        x = layers.GlobalAveragePooling1D()(x)
        
        # Dense layers
        x = layers.Dense(128, activation='relu', kernel_regularizer=keras.regularizers.l2(0.001))(x)
        x = layers.Dropout(dropout)(x)
        x = layers.Dense(64, activation='relu', kernel_regularizer=keras.regularizers.l2(0.001))(x)
        x = layers.Dropout(dropout)(x)
        x = layers.Dense(32, activation='relu', kernel_regularizer=keras.regularizers.l2(0.001))(x)
        
        # Output
        outputs = layers.Dense(1)(x)
        
        model = keras.Model(inputs=inputs, outputs=outputs)
        
        # Compile
        model.compile(
            optimizer=keras.optimizers.Adam(learning_rate=0.001),
            loss='mse',
            metrics=['mae', 'mape']
        )
        
        self.model = model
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
        """Train Transformer model"""
        if self.model is None:
            raise ValueError("Model not built. Call build_model() first.")
        
        # Callbacks
        early_stopping = keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=20,
            restore_best_weights=True,
            verbose=1
        )
        
        reduce_lr = keras.callbacks.ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.5,
            patience=10,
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
        # Need custom objects for transformer layers
        custom_objects = {
            'TransformerBlock': TransformerBlock,
            'PositionalEncoding': PositionalEncoding
        }
        self.model = keras.models.load_model(filepath, custom_objects=custom_objects)
        logger.info(f"Model loaded from {filepath}")
