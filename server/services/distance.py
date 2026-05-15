import math
import random
from typing import Dict, Tuple, List

class DistanceCalculator:
    @staticmethod
    def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Calculate great-circle distance between two points in kilometers"""
        R = 6371  # Earth's radius in kilometers
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = math.sin(delta_lat / 2) ** 2 + \
            math.cos(lat1_rad) * math.cos(lat2_rad) * \
            math.sin(delta_lon / 2) ** 2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        
        distance = R * c
        return round(distance, 2)
    
    @staticmethod
    def calculate_road_distance(distance_km: float) -> float:
        """Convert straight-line distance to realistic road distance"""
        # Add 20-40% for road curvature
        factor = random.uniform(1.2, 1.4)
        return round(distance_km * factor, 2)
    
    @staticmethod
    def calculate_travel_time(distance_km: float, road_type: str = "highway") -> int:
        """Calculate travel time in minutes based on road type"""
        # Average speeds in km/h
        speeds = {
            "highway": 80,
            "city": 40,
            "mountain": 50,
            "default": 60
        }
        
        speed = speeds.get(road_type, speeds["default"])
        time_hours = distance_km / speed
        time_minutes = time_hours * 60
        return int(time_minutes)
    
    @staticmethod
    def generate_traffic_delay(distance_km: float, time_of_day: str = "afternoon") -> int:
        """Generate realistic traffic delay in minutes"""
        # Base delay based on distance
        base_delay = int(distance_km * 0.5)
        
        # Time of day multipliers
        multipliers = {
            "morning_rush": random.uniform(1.5, 2.5),    # 7-9 AM
            "evening_rush": random.uniform(1.5, 2.5),    # 5-7 PM
            "afternoon": random.uniform(0.8, 1.2),       # 10 AM-4 PM
            "night": random.uniform(0.3, 0.7),           # 8 PM-6 AM
            "weekend": random.uniform(0.6, 1.0)          # Weekend
        }
        
        multiplier = multipliers.get(time_of_day, 1.0)
        delay = int(base_delay * multiplier)
        
        # Add random variation
        delay += random.randint(-5, 15)
        
        return max(0, delay)

class RouteGenerator:
    @staticmethod
    def generate_route_points(start: Tuple[float, float], end: Tuple[float, float], num_points: int = 10) -> List[Tuple[float, float]]:
        """Generate intermediate points for route visualization"""
        points = []
        for i in range(num_points + 1):
            t = i / num_points
            # Linear interpolation with slight curve
            lat = start[0] + (end[0] - start[0]) * t
            lng = start[1] + (end[1] - start[1]) * t
            
            # Add slight curvature for realism
            if 0 < t < 1:
                curve = math.sin(t * math.pi) * random.uniform(-0.5, 0.5)
                lat += curve * 0.1
                lng += curve * 0.1
            
            points.append((lat, lng))
        
        return points
    
    @staticmethod
    def calculate_cost(distance_km: float, time_minutes: int, traffic_delay: int, preference: str) -> float:
        """Calculate route cost based on user preference"""
        if preference == "fastest":
            return time_minutes + traffic_delay
        elif preference == "cheapest":
            # Assume ₹10 per km fuel cost
            fuel_cost = distance_km * 10
            # Assume ₹0.5 per minute time cost
            time_cost = time_minutes * 0.5
            return fuel_cost + time_cost
        else:  # fuel_efficient
            # Prioritize shorter distances
            return distance_km * 0.8 + (time_minutes + traffic_delay) * 0.2

class TrafficSimulator:
    @staticmethod
    def get_traffic_condition(hour: int) -> str:
        """Get traffic condition based on time of day"""
        if 7 <= hour <= 9:
            return "heavy"
        elif 17 <= hour <= 19:
            return "heavy"
        elif 10 <= hour <= 16:
            return "moderate"
        else:
            return "light"
    
    @staticmethod
    def get_traffic_delay_factor(condition: str) -> float:
        """Get delay multiplier for traffic condition"""
        factors = {
            "light": 0.1,
            "moderate": 0.2,
            "heavy": 0.4
        }
        return factors.get(condition, 0.2)