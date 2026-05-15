import logging
import math
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

try:
    import googlemaps
except ImportError:  # pragma: no cover
    googlemaps = None


router = APIRouter(tags=["google-maps"])

PLACEHOLDER_VALUES = {
    "",
    "YOUR_API_KEY",
    "YOUR_REAL_API_KEY",
    "YOUR_GOOGLE_MAPS_API_KEY",
    "YOUR_GOOGLE_MAPS_API_KEY_HERE",
    "YOUR_GOOGLE_MAPS_BROWSER_API_KEY",
}


class GeocodeRequest(BaseModel):
    address: str


class GoogleMapsService:
    def __init__(self, api_key: Optional[str], logger: Optional[logging.Logger] = None):
        self.api_key = (api_key or "").strip()
        self.logger = logger or logging.getLogger(__name__)
        self._client = None
        self._client_error = None

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key) and self.api_key not in PLACEHOLDER_VALUES

    @property
    def is_available(self) -> bool:
        return self.client is not None

    @property
    def api_key_preview(self) -> Optional[str]:
        if not self.api_key:
            return None
        if len(self.api_key) <= 8:
            return self.api_key
        return f"{self.api_key[:4]}...{self.api_key[-4:]}"

    @property
    def client(self):
        if self._client is not None or self._client_error is not None:
            return self._client

        if googlemaps is None:
            self._client_error = "googlemaps package is not installed in the selected interpreter."
            self.logger.warning(self._client_error)
            return None

        if not self.is_configured:
            self._client_error = "GOOGLE_MAPS_API_KEY is missing or still set to a placeholder value."
            self.logger.warning(self._client_error)
            return None

        try:
            self._client = googlemaps.Client(key=self.api_key, timeout=10)
            self.logger.info("Google Maps client initialized")
        except Exception as exc:  # pragma: no cover
            self._client_error = str(exc)
            self._client = None
            self.logger.warning("Google Maps client initialization failed: %s", exc)
        return self._client

    def geocode_address(self, address: str) -> dict:
        normalized_address = (address or "").strip()
        if not normalized_address:
            raise ValueError("Address is required")

        if self.client is None:
            raise ValueError(
                self._client_error or "Google Maps is not available. Add a valid API key to server/.env."
            )

        try:
            result = self.client.geocode(normalized_address)
        except Exception as exc:
            self.logger.warning("Google geocode failed for '%s': %s", normalized_address, exc)
            raise ValueError(f"Failed to geocode '{normalized_address}'.") from exc

        if not result:
            raise ValueError(f"No address match found for '{normalized_address}'.")

        top_result = result[0]
        location = top_result["geometry"]["location"]
        return {
            "address": normalized_address,
            "formatted_address": top_result.get("formatted_address", normalized_address),
            "lat": location["lat"],
            "lng": location["lng"],
            "source": "google_maps",
        }

    def populate_coordinates(self, locations: List[BaseModel]) -> List[BaseModel]:
        populated = []
        for location in locations:
            if location.lat is not None and location.lng is not None:
                populated.append(location)
                continue

            geocoded = self.geocode_address(location.address)
            populated.append(
                location.model_copy(
                    update={
                        "address": geocoded["formatted_address"],
                        "lat": geocoded["lat"],
                        "lng": geocoded["lng"],
                    }
                )
            )
        return populated

    def get_distance_matrix(self, locations: List[BaseModel]) -> List[List[dict]]:
        coordinates = [(location.lat, location.lng) for location in locations]

        if self.client is None:
            self.logger.warning("Google Maps unavailable. Using haversine fallback distance matrix.")
            return self._build_fallback_matrix(coordinates)

        try:
            response = self.client.distance_matrix(
                origins=coordinates,
                destinations=coordinates,
                mode="driving",
                units="metric",
            )
            return self._normalize_distance_matrix(response, coordinates)
        except Exception as exc:
            self.logger.warning("Distance matrix lookup failed: %s", exc)
            return self._build_fallback_matrix(coordinates)

    def _normalize_distance_matrix(self, response: dict, coordinates: List[tuple]) -> List[List[dict]]:
        rows = response.get("rows", [])
        matrix = []

        for origin_index, row in enumerate(rows):
            normalized_row = []
            for destination_index, element in enumerate(row.get("elements", [])):
                if origin_index == destination_index:
                    normalized_row.append({"distance": 0.0, "duration": 0.0})
                    continue

                if element.get("status") == "OK":
                    normalized_row.append(
                        {
                            "distance": float(element["distance"]["value"]),
                            "duration": float(element["duration"]["value"]),
                        }
                    )
                else:
                    normalized_row.append(
                        self._haversine_entry(
                            coordinates[origin_index],
                            coordinates[destination_index],
                        )
                    )
            matrix.append(normalized_row)

        if len(matrix) != len(coordinates):
            return self._build_fallback_matrix(coordinates)
        return matrix

    def _build_fallback_matrix(self, coordinates: List[tuple]) -> List[List[dict]]:
        matrix = []
        for origin_index, origin in enumerate(coordinates):
            row = []
            for destination_index, destination in enumerate(coordinates):
                if origin_index == destination_index:
                    row.append({"distance": 0.0, "duration": 0.0})
                else:
                    row.append(self._haversine_entry(origin, destination))
            matrix.append(row)
        return matrix

    def _haversine_entry(self, origin: tuple, destination: tuple) -> dict:
        distance = self._haversine_distance(origin[0], origin[1], destination[0], destination[1])
        average_speed_mps = 13.89
        return {"distance": distance, "duration": distance / average_speed_mps}

    @staticmethod
    def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        radius = 6371000
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)

        a = (
            math.sin(delta_lat / 2) ** 2
            + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon / 2) ** 2
        )
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return radius * c


def get_service(request: Request) -> GoogleMapsService:
    return request.app.state.google_maps_service


@router.post("/api/geocode")
async def geocode_address(payload: GeocodeRequest, request: Request):
    service = get_service(request)
    try:
        return service.geocode_address(payload.address)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
