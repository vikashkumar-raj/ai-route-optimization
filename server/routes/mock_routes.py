from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import random
from datetime import datetime
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from services.distance import DistanceCalculator, RouteGenerator, TrafficSimulator

router = APIRouter()

# Load cities data
import json
CITIES_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "locations.json")

def load_cities():
    with open(CITIES_FILE, 'r') as f:
        data = json.load(f)
        return data['cities']

class RouteRequest(BaseModel):
    source_id: int
    destination_id: int
    preference: str = "fastest"

class RouteResponse(BaseModel):
    source: Dict
    destination: Dict
    distance_km: float
    duration_minutes: int
    traffic_delay_minutes: int
    total_time_minutes: int
    cost: float
    route_points: List[List[float]]
    traffic_condition: str
    route_type: str
    alternatives: List[Dict]

@router.get("/locations")
async def get_locations():
    """Get all available locations"""
    cities = load_cities()
    return {"locations": cities}

@router.post("/route", response_model=RouteResponse)
async def calculate_route(request: RouteRequest):
    """Calculate route between two cities"""
    cities = load_cities()
    
    # Find source and destination
    source = next((c for c in cities if c['id'] == request.source_id), None)
    destination = next((c for c in cities if c['id'] == request.destination_id), None)
    
    if not source or not destination:
        raise HTTPException(status_code=404, detail="City not found")
    
    if source['id'] == destination['id']:
        raise HTTPException(status_code=400, detail="Source and destination cannot be same")
    
    # Calculate straight-line distance
    straight_distance = DistanceCalculator.haversine(
        source['lat'], source['lng'],
        destination['lat'], destination['lng']
    )
    
    # Calculate road distance (20-40% more)
    road_distance = DistanceCalculator.calculate_road_distance(straight_distance)
    
    # Determine route type based on cities
    route_types = ["NH", "SH", "Expressway", "State Highway"]
    route_type = random.choice(route_types)
    
    # Calculate base travel time
    base_time = DistanceCalculator.calculate_travel_time(road_distance, "highway")
    
    # Get current hour for traffic simulation
    current_hour = datetime.now().hour
    traffic_condition = TrafficSimulator.get_traffic_condition(current_hour)
    traffic_factor = TrafficSimulator.get_traffic_delay_factor(traffic_condition)
    
    # Calculate traffic delay
    traffic_delay = int(base_time * traffic_factor)
    traffic_delay += random.randint(5, 15)  # Additional random delay
    
    total_time = base_time + traffic_delay
    
    # Calculate cost based on preference
    cost = RouteGenerator.calculate_cost(road_distance, base_time, traffic_delay, request.preference)
    
    # Generate route points for visualization
    route_points = RouteGenerator.generate_route_points(
        (source['lat'], source['lng']),
        (destination['lat'], destination['lng']),
        num_points=20
    )
    
    # Generate alternative routes
    alternatives = generate_alternatives(source, destination, road_distance, base_time, request.preference)
    
    return RouteResponse(
        source={
            "id": source['id'],
            "name": source['name'],
            "lat": source['lat'],
            "lng": source['lng'],
            "state": source['state']
        },
        destination={
            "id": destination['id'],
            "name": destination['name'],
            "lat": destination['lat'],
            "lng": destination['lng'],
            "state": destination['state']
        },
        distance_km=road_distance,
        duration_minutes=base_time,
        traffic_delay_minutes=traffic_delay,
        total_time_minutes=total_time,
        cost=round(cost, 2),
        route_points=[[p[0], p[1]] for p in route_points],
        traffic_condition=traffic_condition,
        route_type=route_type,
        alternatives=alternatives
    )

def generate_alternatives(source: Dict, destination: Dict, base_distance: float, base_time: int, preference: str) -> List[Dict]:
    """Generate alternative routes for comparison"""
    alternatives = []
    
    # Alternative 1: Shorter but slower route
    alt1_distance = base_distance * 0.85
    alt1_time = int(base_time * 1.3)
    alt1_traffic = int(alt1_time * 0.15)
    
    # Alternative 2: Longer but faster route
    alt2_distance = base_distance * 1.2
    alt2_time = int(base_time * 0.8)
    alt2_traffic = int(alt2_time * 0.25)
    
    alternatives.append({
        "name": "Scenic Route",
        "type": "Alternative 1",
        "distance_km": round(alt1_distance, 2),
        "duration_minutes": alt1_time,
        "traffic_delay_minutes": alt1_traffic,
        "total_time_minutes": alt1_time + alt1_traffic,
        "cost": round(RouteGenerator.calculate_cost(alt1_distance, alt1_time, alt1_traffic, preference), 2),
        "color": "#ffa500"
    })
    
    alternatives.append({
        "name": "Express Route",
        "type": "Alternative 2",
        "distance_km": round(alt2_distance, 2),
        "duration_minutes": alt2_time,
        "traffic_delay_minutes": alt2_traffic,
        "total_time_minutes": alt2_time + alt2_traffic,
        "cost": round(RouteGenerator.calculate_cost(alt2_distance, alt2_time, alt2_traffic, preference), 2),
        "color": "#00ff88"
    })
    
    return alternatives