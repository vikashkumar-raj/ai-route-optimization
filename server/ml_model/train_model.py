import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pickle
import os

def generate_training_data(n_samples=10000):
    """Generate synthetic training data for traffic prediction"""
    np.random.seed(42)
    
    # Features
    distances = np.random.uniform(0.5, 50, n_samples)  # km
    time_factors = np.random.uniform(0, 1, n_samples)  # 0=night, 1=rush hour
    day_factors = np.random.choice([0.5, 1.0], n_samples)  # 0.5=weekend, 1=weekday
    
    # Target: traffic delay in seconds
    # Realistic traffic delay model
    base_delay = distances * 60  # 1 min per km base
    rush_hour_multiplier = 1 + time_factors * 2  # up to 3x delay in rush hour
    weekday_multiplier = day_factors  # more traffic on weekdays
    noise = np.random.normal(0, 30, n_samples)  # random noise
    
    traffic_delay = base_delay * rush_hour_multiplier * weekday_multiplier + noise
    traffic_delay = np.maximum(0, traffic_delay)  # no negative delays
    
    # Create DataFrame
    df = pd.DataFrame({
        'distance': distances,
        'time_factor': time_factors,
        'day_factor': day_factors,
        'traffic_delay': traffic_delay
    })
    
    return df

def train_model():
    """Train Random Forest model for traffic prediction"""
    print("Generating training data...")
    df = generate_training_data(10000)
    
    # Prepare features and target
    X = df[['distance', 'time_factor', 'day_factor']]
    y = df['traffic_delay']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Train model
    print("Training Random Forest model...")
    model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
    model.fit(X_train_scaled, y_train)
    
    # Evaluate
    train_score = model.score(X_train_scaled, y_train)
    test_score = model.score(X_test_scaled, y_test)
    
    print(f"R² Score - Train: {train_score:.3f}, Test: {test_score:.3f}")
    
    # Save model
    model_path = os.path.join(os.path.dirname(__file__), 'traffic_model.pkl')
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    
    print(f"Model saved to {model_path}")
    
    return model

if __name__ == "__main__":
    train_model()