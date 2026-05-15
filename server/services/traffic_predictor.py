import pickle
import warnings
from datetime import datetime
from pathlib import Path
from typing import Optional


class TrafficPredictor:
    def __init__(self, model_path: Optional[Path] = None):
        self.model_path = model_path or (Path(__file__).resolve().parent.parent / "ml_model" / "traffic_model.pkl")
        self.model = self._load_model()

    def _load_model(self):
        if not self.model_path.exists():
            return None
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                with self.model_path.open("rb") as handle:
                    return pickle.load(handle)
        except Exception:
            return None

    def predict_delay_seconds(self, distance_meters: float) -> float:
        if self.model is not None:
            try:
                features = [[distance_meters, self._time_factor(), self._day_factor()]]
                prediction = self.model.predict(features)[0]
                return max(0.0, float(prediction))
            except Exception:
                pass

        hour = datetime.now().hour
        if 7 <= hour <= 9 or 17 <= hour <= 19:
            multiplier = 0.25
        elif 10 <= hour <= 16:
            multiplier = 0.12
        else:
            multiplier = 0.05
        return distance_meters * multiplier / 13.89

    @staticmethod
    def _time_factor() -> float:
        hour = datetime.now().hour
        if 7 <= hour <= 9:
            return 0.8
        if 17 <= hour <= 19:
            return 0.9
        if 10 <= hour <= 16:
            return 0.5
        return 0.2

    @staticmethod
    def _day_factor() -> float:
        return 1.0 if datetime.now().weekday() < 5 else 0.6
