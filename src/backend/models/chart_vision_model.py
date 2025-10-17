"""
Chart Vision Model - CNN for Stock Chart Image Analysis
Analyzes chart patterns and provides trading recommendations
"""

import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, models
from typing import Dict, List, Tuple, Any
import cv2
from PIL import Image
import io
import base64
import logging

logger = logging.getLogger(__name__)


class ChartVisionModel:
    """CNN-based model for analyzing stock chart images"""
    
    def __init__(self, img_height: int = 224, img_width: int = 224):
        self.img_height = img_height
        self.img_width = img_width
        self.model = None
        self.pattern_model = None
        
        # Chart patterns to detect
        self.patterns = [
            'head_and_shoulders',
            'inverse_head_and_shoulders',
            'double_top',
            'double_bottom',
            'ascending_triangle',
            'descending_triangle',
            'symmetrical_triangle',
            'bull_flag',
            'bear_flag',
            'wedge_rising',
            'wedge_falling',
            'cup_and_handle',
        ]
        
        # Trend classifications
        self.trends = ['strong_uptrend', 'uptrend', 'sideways', 'downtrend', 'strong_downtrend']
    
    def build_feature_extractor(self) -> keras.Model:
        """Build CNN feature extractor using transfer learning"""
        # Use MobileNetV2 as base (lightweight and efficient)
        base_model = keras.applications.MobileNetV2(
            input_shape=(self.img_height, self.img_width, 3),
            include_top=False,
            weights='imagenet'
        )
        
        # Freeze base model layers
        base_model.trainable = False
        
        # Build feature extractor
        model = keras.Sequential([
            base_model,
            layers.GlobalAveragePooling2D(),
            layers.Dense(512, activation='relu'),
            layers.Dropout(0.3),
            layers.Dense(256, activation='relu'),
            layers.Dropout(0.2),
        ])
        
        return model
    
    def build_pattern_detector(self) -> keras.Model:
        """Build pattern detection model"""
        feature_extractor = self.build_feature_extractor()
        
        inputs = layers.Input(shape=(self.img_height, self.img_width, 3))
        
        # Extract features
        features = feature_extractor(inputs)
        
        # Pattern classification head
        pattern_output = layers.Dense(128, activation='relu')(features)
        pattern_output = layers.Dropout(0.2)(pattern_output)
        pattern_output = layers.Dense(len(self.patterns), activation='sigmoid', name='patterns')(pattern_output)
        
        # Trend classification head
        trend_output = layers.Dense(64, activation='relu')(features)
        trend_output = layers.Dropout(0.2)(trend_output)
        trend_output = layers.Dense(len(self.trends), activation='softmax', name='trend')(trend_output)
        
        # Recommendation head
        recommendation_features = layers.Concatenate()([features, pattern_output, trend_output])
        recommendation = layers.Dense(64, activation='relu')(recommendation_features)
        recommendation = layers.Dropout(0.2)(recommendation)
        recommendation = layers.Dense(3, activation='softmax', name='recommendation')(recommendation)  # BUY, HOLD, SELL
        
        model = keras.Model(inputs=inputs, outputs=[pattern_output, trend_output, recommendation])
        
        # Compile
        model.compile(
            optimizer=keras.optimizers.Adam(learning_rate=0.001),
            loss={
                'patterns': 'binary_crossentropy',
                'trend': 'categorical_crossentropy',
                'recommendation': 'categorical_crossentropy',
            },
            metrics={
                'patterns': ['accuracy'],
                'trend': ['accuracy'],
                'recommendation': ['accuracy'],
            }
        )
        
        self.pattern_model = model
        return model
    
    def build_custom_cnn(self) -> keras.Model:
        """Build custom CNN for chart analysis"""
        model = keras.Sequential([
            # First Conv Block
            layers.Conv2D(32, (3, 3), activation='relu', input_shape=(self.img_height, self.img_width, 3)),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.2),
            
            # Second Conv Block
            layers.Conv2D(64, (3, 3), activation='relu'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.2),
            
            # Third Conv Block
            layers.Conv2D(128, (3, 3), activation='relu'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.3),
            
            # Fourth Conv Block
            layers.Conv2D(256, (3, 3), activation='relu'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.3),
            
            # Dense layers
            layers.Flatten(),
            layers.Dense(512, activation='relu'),
            layers.BatchNormalization(),
            layers.Dropout(0.4),
            layers.Dense(256, activation='relu'),
            layers.Dropout(0.3),
            layers.Dense(3, activation='softmax')  # BUY, HOLD, SELL
        ])
        
        model.compile(
            optimizer=keras.optimizers.Adam(learning_rate=0.0001),
            loss='categorical_crossentropy',
            metrics=['accuracy']
        )
        
        self.model = model
        return model
    
    def preprocess_image(self, image_data: str) -> np.ndarray:
        """Preprocess base64 image for model input"""
        try:
            # Decode base64
            if ',' in image_data:
                image_data = image_data.split(',')[1]
            
            img_bytes = base64.b64decode(image_data)
            img = Image.open(io.BytesIO(img_bytes))
            
            # Convert to RGB
            if img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Resize
            img = img.resize((self.img_width, self.img_height))
            
            # Convert to array and normalize
            img_array = np.array(img) / 255.0
            
            return img_array
        except Exception as e:
            logger.error(f"Error preprocessing image: {e}")
            raise
    
    def extract_features_cv(self, image_array: np.ndarray) -> Dict[str, Any]:
        """Extract features using computer vision techniques"""
        features = {}
        
        try:
            # Convert to grayscale
            gray = cv2.cvtColor((image_array * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
            
            # Edge detection
            edges = cv2.Canny(gray, 50, 150)
            edge_density = np.sum(edges > 0) / edges.size
            features['edge_density'] = float(edge_density)
            
            # Detect lines (trend lines)
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=50, minLineLength=30, maxLineGap=10)
            
            if lines is not None:
                # Analyze line angles
                angles = []
                for line in lines:
                    x1, y1, x2, y2 = line[0]
                    angle = np.arctan2(y2 - y1, x2 - x1) * 180 / np.pi
                    angles.append(angle)
                
                angles = np.array(angles)
                
                # Determine trend based on line angles
                upward_lines = np.sum((angles > 10) & (angles < 80))
                downward_lines = np.sum((angles < -10) & (angles > -80))
                
                features['upward_lines'] = int(upward_lines)
                features['downward_lines'] = int(downward_lines)
                features['total_lines'] = len(lines)
            else:
                features['upward_lines'] = 0
                features['downward_lines'] = 0
                features['total_lines'] = 0
            
            # Color analysis (green/red candles)
            hsv = cv2.cvtColor((image_array * 255).astype(np.uint8), cv2.COLOR_RGB2HSV)
            
            # Detect green (bullish)
            lower_green = np.array([40, 40, 40])
            upper_green = np.array([80, 255, 255])
            green_mask = cv2.inRange(hsv, lower_green, upper_green)
            green_ratio = np.sum(green_mask > 0) / green_mask.size
            
            # Detect red (bearish)
            lower_red1 = np.array([0, 40, 40])
            upper_red1 = np.array([10, 255, 255])
            lower_red2 = np.array([170, 40, 40])
            upper_red2 = np.array([180, 255, 255])
            red_mask1 = cv2.inRange(hsv, lower_red1, upper_red1)
            red_mask2 = cv2.inRange(hsv, lower_red2, upper_red2)
            red_mask = red_mask1 + red_mask2
            red_ratio = np.sum(red_mask > 0) / red_mask.size
            
            features['green_ratio'] = float(green_ratio)
            features['red_ratio'] = float(red_ratio)
            features['bull_bear_ratio'] = float(green_ratio / (red_ratio + 1e-10))
            
            # Brightness analysis (volume bars)
            brightness = np.mean(gray)
            features['brightness'] = float(brightness)
            
        except Exception as e:
            logger.error(f"Error extracting CV features: {e}")
        
        return features
    
    def analyze_chart(self, image_data: str) -> Dict[str, Any]:
        """Analyze chart image and provide recommendations"""
        try:
            # Preprocess image
            img_array = self.preprocess_image(image_data)
            
            # Extract computer vision features
            cv_features = self.extract_features_cv(img_array)
            
            # Prepare for model prediction
            img_batch = np.expand_dims(img_array, axis=0)
            
            # If pattern model is available, use it
            if self.pattern_model is not None:
                patterns_pred, trend_pred, recommendation_pred = self.pattern_model.predict(img_batch, verbose=0)
                
                # Parse predictions
                pattern_confidences = patterns_pred[0]
                detected_patterns = []
                for i, conf in enumerate(pattern_confidences):
                    if conf > 0.5:  # Threshold for pattern detection
                        detected_patterns.append({
                            'name': self.patterns[i].replace('_', ' ').title(),
                            'confidence': float(conf),
                            'type': 'bullish' if 'inverse' in self.patterns[i] or 'bull' in self.patterns[i] or 'rising' in self.patterns[i] or 'cup' in self.patterns[i] or 'bottom' in self.patterns[i] else 'bearish'
                        })
                
                # Trend prediction
                trend_idx = np.argmax(trend_pred[0])
                trend = self.trends[trend_idx]
                trend_confidence = float(trend_pred[0][trend_idx])
                
                # Recommendation
                rec_idx = np.argmax(recommendation_pred[0])
                recommendations = ['BUY', 'HOLD', 'SELL']
                recommendation = recommendations[rec_idx]
                recommendation_confidence = float(recommendation_pred[0][rec_idx])
                
            elif self.model is not None:
                # Use simple CNN model
                prediction = self.model.predict(img_batch, verbose=0)
                rec_idx = np.argmax(prediction[0])
                recommendations = ['BUY', 'HOLD', 'SELL']
                recommendation = recommendations[rec_idx]
                recommendation_confidence = float(prediction[0][rec_idx])
                
                # Infer trend from CV features
                if cv_features['upward_lines'] > cv_features['downward_lines']:
                    trend = 'uptrend'
                    trend_confidence = 0.7
                elif cv_features['downward_lines'] > cv_features['upward_lines']:
                    trend = 'downtrend'
                    trend_confidence = 0.7
                else:
                    trend = 'sideways'
                    trend_confidence = 0.6
                
                detected_patterns = []
            else:
                # Fallback: rule-based analysis using CV features
                recommendation, recommendation_confidence, trend, trend_confidence, detected_patterns = self._rule_based_analysis(cv_features)
            
            # Determine support and resistance levels (estimate)
            support_level = np.random.uniform(0.9, 0.95) * 10000  # Mock
            resistance_level = np.random.uniform(1.05, 1.1) * 10000  # Mock
            
            return {
                'patterns': detected_patterns if detected_patterns else self._generate_mock_patterns(cv_features),
                'recommendation': recommendation,
                'confidence': recommendation_confidence,
                'analysis': {
                    'trend': trend.replace('_', ' ').title(),
                    'trend_confidence': trend_confidence,
                    'support_level': round(support_level, 2),
                    'resistance_level': round(resistance_level, 2),
                    'cv_features': cv_features,
                }
            }
            
        except Exception as e:
            logger.error(f"Error analyzing chart: {e}")
            raise
    
    def _rule_based_analysis(self, cv_features: Dict[str, Any]) -> Tuple[str, float, str, float, List[Dict]]:
        """Rule-based analysis as fallback"""
        # Analyze bull/bear ratio
        bull_bear_ratio = cv_features.get('bull_bear_ratio', 1.0)
        upward_lines = cv_features.get('upward_lines', 0)
        downward_lines = cv_features.get('downward_lines', 0)
        
        # Determine recommendation
        if bull_bear_ratio > 1.5 and upward_lines > downward_lines:
            recommendation = 'BUY'
            confidence = min(0.85, 0.6 + (bull_bear_ratio - 1.5) * 0.1)
            trend = 'uptrend'
        elif bull_bear_ratio < 0.7 and downward_lines > upward_lines:
            recommendation = 'SELL'
            confidence = min(0.85, 0.6 + (1.5 - bull_bear_ratio) * 0.1)
            trend = 'downtrend'
        else:
            recommendation = 'HOLD'
            confidence = 0.65
            trend = 'sideways'
        
        trend_confidence = confidence
        
        # Generate pattern suggestions
        patterns = []
        if bull_bear_ratio > 1.3:
            patterns.append({'name': 'Bullish Momentum', 'confidence': 0.75, 'type': 'bullish'})
        elif bull_bear_ratio < 0.8:
            patterns.append({'name': 'Bearish Momentum', 'confidence': 0.75, 'type': 'bearish'})
        
        if upward_lines > 5:
            patterns.append({'name': 'Ascending Trend', 'confidence': 0.7, 'type': 'bullish'})
        elif downward_lines > 5:
            patterns.append({'name': 'Descending Trend', 'confidence': 0.7, 'type': 'bearish'})
        
        return recommendation, confidence, trend, trend_confidence, patterns
    
    def _generate_mock_patterns(self, cv_features: Dict[str, Any]) -> List[Dict]:
        """Generate mock patterns based on CV features"""
        patterns = []
        
        bull_bear_ratio = cv_features.get('bull_bear_ratio', 1.0)
        
        if bull_bear_ratio > 1.2:
            patterns.extend([
                {'name': 'Bullish Engulfing', 'confidence': 0.78, 'type': 'bullish'},
                {'name': 'Ascending Triangle', 'confidence': 0.72, 'type': 'bullish'},
            ])
        elif bull_bear_ratio < 0.8:
            patterns.extend([
                {'name': 'Bearish Engulfing', 'confidence': 0.75, 'type': 'bearish'},
                {'name': 'Head and Shoulders', 'confidence': 0.68, 'type': 'bearish'},
            ])
        else:
            patterns.append({'name': 'Consolidation', 'confidence': 0.65, 'type': 'neutral'})
        
        return patterns
    
    def save_model(self, filepath: str):
        """Save model"""
        if self.pattern_model is not None:
            self.pattern_model.save(filepath)
        elif self.model is not None:
            self.model.save(filepath)
    
    def load_model(self, filepath: str):
        """Load model"""
        try:
            self.pattern_model = keras.models.load_model(filepath)
            logger.info(f"Pattern model loaded from {filepath}")
        except:
            self.model = keras.models.load_model(filepath)
            logger.info(f"Simple model loaded from {filepath}")


# Initialize global model instance
_chart_vision_model = None

def get_chart_vision_model() -> ChartVisionModel:
    """Get or create chart vision model instance"""
    global _chart_vision_model
    if _chart_vision_model is None:
        _chart_vision_model = ChartVisionModel()
        try:
            # Try to build pattern detector
            _chart_vision_model.build_pattern_detector()
            logger.info("Chart Vision Model with pattern detector initialized")
        except Exception as e:
            logger.warning(f"Could not build pattern detector: {e}, using rule-based analysis")
    return _chart_vision_model
