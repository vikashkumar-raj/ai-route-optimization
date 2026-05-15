import time
from datetime import datetime
from typing import Dict, List

try:
    from services.traffic_predictor import TrafficPredictor
except ModuleNotFoundError:  # pragma: no cover
    from server.services.traffic_predictor import TrafficPredictor


class BranchAndBoundSolver:
    def __init__(self, distance_matrix: List[List[Dict]], preference: str):
        self.distance_matrix = distance_matrix
        self.preference = preference
        self.num_nodes = len(distance_matrix)
        self.nodes_explored = 0
        self.pruned_branches = 0
        self.explored_paths = []
        self.pruned_paths = []
        self.traffic_predictor = TrafficPredictor()

    def calculate_cost(self, from_node: int, to_node: int) -> float:
        base_distance = self.distance_matrix[from_node][to_node]["distance"]
        base_duration = self.distance_matrix[from_node][to_node]["duration"]
        traffic_delay = self.traffic_predictor.predict_delay_seconds(base_distance)

        if self.preference == "cheapest":
            fuel_cost = (base_distance / 1000) * 0.5
            time_cost = (base_duration / 60) * 0.1
            return fuel_cost + time_cost

        if self.preference == "fuel_efficient":
            return (base_distance / 1000) * 0.8 + ((base_duration + traffic_delay) / 60) * 0.2

        return base_duration + traffic_delay

    def solve(self) -> Dict:
        start_time = time.time()

        initial_path = self.nearest_neighbor()
        best_path = initial_path + [initial_path[0]]
        best_cost = self.calculate_cycle_cost(best_path)

        current_path = [0]
        visited = {0}

        def backtrack(path: List[int], visited_set: set, current_cost: float):
            nonlocal best_path, best_cost

            self.nodes_explored += 1
            self.explored_paths.append(path.copy())

            if len(path) == self.num_nodes:
                cycle = path + [path[0]]
                total_cost = current_cost + self.calculate_cost(path[-1], path[0])
                if total_cost < best_cost:
                    best_cost = total_cost
                    best_path = cycle
                return

            for next_node in range(self.num_nodes):
                if next_node in visited_set:
                    continue

                step_cost = self.calculate_cost(path[-1], next_node)
                lower_bound = current_cost + step_cost + self.estimate_remaining_cost(next_node, visited_set | {next_node})

                if lower_bound >= best_cost:
                    self.pruned_branches += 1
                    self.pruned_paths.append(path + [next_node])
                    continue

                visited_set.add(next_node)
                path.append(next_node)
                backtrack(path, visited_set, current_cost + step_cost)
                path.pop()
                visited_set.remove(next_node)

        backtrack(current_path, visited, 0.0)

        execution_time = time.time() - start_time
        route_details = self.build_route_details(best_path)

        return {
            "optimal_route": route_details,
            "total_distance": self.calculate_total_distance(best_path) / 1000,
            "total_duration": self.calculate_total_duration(best_path) / 60,
            "total_cost": best_cost,
            "nodes_explored": self.nodes_explored,
            "pruned_branches": self.pruned_branches,
            "execution_time": execution_time,
            "confidence_score": self.calculate_confidence_score(),
            "explanation": self.generate_explanation(best_path, best_cost),
            "explored_paths": self.explored_paths[:100],
            "pruned_paths": self.pruned_paths[:100],
        }

    def nearest_neighbor(self) -> List[int]:
        unvisited = set(range(1, self.num_nodes))
        path = [0]
        current = 0

        while unvisited:
            next_node = min(unvisited, key=lambda node: self.calculate_cost(current, node))
            path.append(next_node)
            unvisited.remove(next_node)
            current = next_node

        return path

    def estimate_remaining_cost(self, current_node: int, visited_set: set) -> float:
        remaining = [index for index in range(self.num_nodes) if index not in visited_set]
        if not remaining:
            return self.calculate_cost(current_node, 0)

        estimate = min(self.calculate_cost(current_node, node) for node in remaining)
        estimate += min(self.calculate_cost(node, 0) for node in remaining)
        return estimate

    def calculate_cycle_cost(self, path: List[int]) -> float:
        return sum(self.calculate_cost(path[index], path[index + 1]) for index in range(len(path) - 1))

    def calculate_total_distance(self, path: List[int]) -> float:
        return sum(
            self.distance_matrix[path[index]][path[index + 1]]["distance"]
            for index in range(len(path) - 1)
        )

    def calculate_total_duration(self, path: List[int]) -> float:
        return sum(
            self.distance_matrix[path[index]][path[index + 1]]["duration"]
            for index in range(len(path) - 1)
        )

    def build_route_details(self, path: List[int]) -> List[Dict]:
        details = []
        for index in range(len(path) - 1):
            from_index = path[index]
            to_index = path[index + 1]
            details.append(
                {
                    "from_index": from_index,
                    "to_index": to_index,
                    "distance": self.distance_matrix[from_index][to_index]["distance"] / 1000,
                    "duration": self.distance_matrix[from_index][to_index]["duration"] / 60,
                    "cost": self.calculate_cost(from_index, to_index),
                }
            )
        return details

    def calculate_confidence_score(self) -> float:
        total = self.nodes_explored + self.pruned_branches
        if total == 0:
            return 0.0
        return min(0.95, 0.5 + (self.pruned_branches / total) * 0.45)

    def generate_explanation(self, path: List[int], cost: float) -> str:
        pruning_rate = (self.pruned_branches / max(1, self.nodes_explored + self.pruned_branches)) * 100
        initial_cost = self.calculate_cycle_cost(self.nearest_neighbor() + [0])
        timestamp = datetime.now().strftime("%H:%M")
        return (
            f"Branch and Bound optimization completed at {timestamp}.\n"
            f"- Found a route covering {len(path) - 1} legs.\n"
            f"- Total optimization cost: {cost:.2f}.\n"
            f"- Explored {self.nodes_explored} partial paths.\n"
            f"- Pruned {self.pruned_branches} branches ({pruning_rate:.1f}% pruning rate).\n"
            f"- Initial nearest-neighbor bound was {initial_cost:.2f}."
        )
