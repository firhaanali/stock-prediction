"""
Ensemble Methods for Stock Price Prediction
Combines multiple models for robust predictions
"""

import numpy as np
from typing import List, Dict, Tuple
import logging
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from xgboost import XGBRegressor
from sklearn.linear_model import Ridge
import joblib

logger = logging.getLogger(__name__)


class EnsemblePredictor:
    """Ensemble predictor combining multiple models"""
    
    def __init__(self, models: Dict[str, any] = None):
        self.models = models or {}
        self.weights = {}
        self.predictions_cache = {}
    
    def add_model(self, name: str, model: any, weight: float = 1.0):
        """Add a model to the ensemble"""
        self.models[name] = model
        self.weights[name] = weight
    
    def weighted_average_prediction(self, predictions: Dict[str, np.ndarray]) -> np.ndarray:
        """Calculate weighted average of predictions"""
        total_weight = sum(self.weights.values())
        weighted_pred = np.zeros_like(list(predictions.values())[0])
        
        for name, pred in predictions.items():
            weight = self.weights.get(name, 1.0)
            weighted_pred += pred * (weight / total_weight)
        
        return weighted_pred
    
    def predict(self, X: np.ndarray) -> Tuple[np.ndarray, Dict[str, np.ndarray]]:
        """Make ensemble prediction"""
        predictions = {}
        
        for name, model in self.models.items():
            try:
                predictions[name] = model.predict(X)
            except Exception as e:
                logger.error(f"Error predicting with {name}: {e}")
                continue
        
        if not predictions:
            raise ValueError("No models produced predictions")
        
        ensemble_pred = self.weighted_average_prediction(predictions)
        return ensemble_pred, predictions
    
    def predict_with_confidence(
        self,
        X: np.ndarray
    ) -> Tuple[np.ndarray, np.ndarray, Dict[str, np.ndarray]]:
        """Predict with confidence intervals"""
        ensemble_pred, individual_preds = self.predict(X)
        
        # Calculate confidence based on prediction variance
        pred_array = np.array(list(individual_preds.values()))
        confidence = 1.0 / (1.0 + np.std(pred_array, axis=0))
        
        return ensemble_pred, confidence, individual_preds
    
    def optimize_weights(
        self,
        X_val: np.ndarray,
        y_val: np.ndarray,
        method: str = 'mse'
    ):
        """Optimize ensemble weights based on validation performance"""
        # Get predictions from all models
        predictions = {}
        for name, model in self.models.items():
            try:
                predictions[name] = model.predict(X_val).flatten()
            except Exception as e:
                logger.error(f"Error getting predictions from {name}: {e}")
                continue
        
        if method == 'mse':
            # Calculate MSE for each model
            mses = {}
            for name, pred in predictions.items():
                mse = np.mean((pred - y_val.flatten()) ** 2)
                mses[name] = mse
            
            # Inverse MSE weighting
            total_inv_mse = sum(1.0 / mse for mse in mses.values())
            for name, mse in mses.items():
                self.weights[name] = (1.0 / mse) / total_inv_mse
        
        logger.info(f"Optimized weights: {self.weights}")
    
    def get_model_performances(
        self,
        X_test: np.ndarray,
        y_test: np.ndarray
    ) -> Dict[str, Dict[str, float]]:
        """Evaluate individual model performances"""
        performances = {}
        
        for name, model in self.models.items():
            try:
                pred = model.predict(X_test).flatten()
                y_test_flat = y_test.flatten()
                
                mse = np.mean((pred - y_test_flat) ** 2)
                mae = np.mean(np.abs(pred - y_test_flat))
                rmse = np.sqrt(mse)
                
                # MAPE (handling zero values)
                mape = np.mean(np.abs((y_test_flat - pred) / (y_test_flat + 1e-10))) * 100
                
                performances[name] = {
                    'mse': float(mse),
                    'mae': float(mae),
                    'rmse': float(rmse),
                    'mape': float(mape)
                }
            except Exception as e:
                logger.error(f"Error evaluating {name}: {e}")
                continue
        
        return performances


class TreeEnsemblePredictor:
    """Ensemble of tree-based models (RF, GBM, XGBoost)"""
    
    def __init__(self):
        self.models = {}
        self.is_trained = False
    
    def build_models(self):
        """Build tree-based models"""
        # Random Forest
        self.models['random_forest'] = RandomForestRegressor(
            n_estimators=200,
            max_depth=15,
            min_samples_split=5,
            min_samples_leaf=2,
            max_features='sqrt',
            random_state=42,
            n_jobs=-1
        )
        
        # Gradient Boosting
        self.models['gradient_boosting'] = GradientBoostingRegressor(
            n_estimators=200,
            learning_rate=0.05,
            max_depth=7,
            min_samples_split=5,
            min_samples_leaf=2,
            subsample=0.8,
            random_state=42
        )
        
        # XGBoost
        self.models['xgboost'] = XGBRegressor(
            n_estimators=200,
            learning_rate=0.05,
            max_depth=7,
            min_child_weight=3,
            subsample=0.8,
            colsample_bytree=0.8,
            gamma=0.1,
            reg_alpha=0.1,
            reg_lambda=1.0,
            random_state=42,
            n_jobs=-1
        )
    
    def train(self, X_train: np.ndarray, y_train: np.ndarray):
        """Train all tree models"""
        if not self.models:
            self.build_models()
        
        # Reshape if needed
        if len(X_train.shape) == 3:
            X_train = X_train.reshape(X_train.shape[0], -1)
        
        y_train = y_train.flatten()
        
        for name, model in self.models.items():
            logger.info(f"Training {name}...")
            model.fit(X_train, y_train)
        
        self.is_trained = True
        logger.info("All tree models trained successfully")
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Make ensemble prediction"""
        if not self.is_trained:
            raise ValueError("Models not trained")
        
        # Reshape if needed
        if len(X.shape) == 3:
            X = X.reshape(X.shape[0], -1)
        
        predictions = []
        for name, model in self.models.items():
            pred = model.predict(X)
            predictions.append(pred)
        
        # Average predictions
        ensemble_pred = np.mean(predictions, axis=0)
        return ensemble_pred
    
    def get_feature_importance(self) -> Dict[str, np.ndarray]:
        """Get feature importance from tree models"""
        importances = {}
        
        for name, model in self.models.items():
            if hasattr(model, 'feature_importances_'):
                importances[name] = model.feature_importances_
        
        return importances
    
    def save_models(self, filepath: str):
        """Save all models"""
        joblib.dump(self.models, filepath)
        logger.info(f"Models saved to {filepath}")
    
    def load_models(self, filepath: str):
        """Load models from file"""
        self.models = joblib.load(filepath)
        self.is_trained = True
        logger.info(f"Models loaded from {filepath}")


class StackingEnsemble:
    """Stacking ensemble with meta-learner"""
    
    def __init__(self, base_models: Dict[str, any], meta_model=None):
        self.base_models = base_models
        self.meta_model = meta_model or Ridge(alpha=1.0)
        self.is_trained = False
    
    def train(
        self,
        X_train: np.ndarray,
        y_train: np.ndarray,
        X_val: np.ndarray,
        y_val: np.ndarray
    ):
        """Train base models and meta-learner"""
        # Get base model predictions on validation set
        base_predictions = []
        
        for name, model in self.base_models.items():
            logger.info(f"Getting predictions from {name}...")
            pred = model.predict(X_val)
            base_predictions.append(pred.flatten())
        
        # Stack predictions
        meta_features = np.column_stack(base_predictions)
        
        # Train meta-learner
        logger.info("Training meta-learner...")
        self.meta_model.fit(meta_features, y_val.flatten())
        
        self.is_trained = True
        logger.info("Stacking ensemble trained successfully")
    
    def predict(self, X: np.ndarray) -> np.ndarray:
        """Make stacked prediction"""
        if not self.is_trained:
            raise ValueError("Ensemble not trained")
        
        # Get base model predictions
        base_predictions = []
        for name, model in self.base_models.items():
            pred = model.predict(X)
            base_predictions.append(pred.flatten())
        
        # Stack predictions
        meta_features = np.column_stack(base_predictions)
        
        # Meta-learner prediction
        final_pred = self.meta_model.predict(meta_features)
        return final_pred
