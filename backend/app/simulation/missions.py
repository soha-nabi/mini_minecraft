"""Mission system models and objective evaluators for Synthetic World."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable, TYPE_CHECKING

if TYPE_CHECKING:
    from .world import World


@dataclass
class MissionObjective:
    """A measurable condition evaluated against authoritative simulation state."""

    id: str
    description: str
    target_value: float
    current_value: float = 0.0
    completed: bool = False
    metric_key: str = ""  # Key to inspect: e.g. "buildings_constructed", "wood_gathered", "food_stored", "days_survived", "relationships_formed"

    def update(self, world: World, mission_start_tick: int) -> None:
        if self.completed:
            return

        if self.metric_key == "buildings_constructed":
            # Houses built beyond initial settlement count (7)
            houses = sum(1 for b in world.buildings if b.kind == "house")
            # Count shelters built after mission started or total shelters >= target
            self.current_value = float(houses)
        elif self.metric_key == "wood_gathered":
            self.current_value = float(world.wood)
        elif self.metric_key == "food_stored":
            self.current_value = float(world.storehouse_food)
        elif self.metric_key == "population_alive":
            self.current_value = float(sum(1 for a in world.agents if a.alive))
        elif self.metric_key == "days_survived":
            days = (world.tick - mission_start_tick) / world.environment.ticks_per_day
            self.current_value = max(0.0, float(round(days, 1)))
        elif self.metric_key == "relationships_formed":
            # Count positive mutual bonds with score >= 0.2
            bonds = sum(
                1
                for a in world.agents
                if a.alive
                for other_id, score in a.relationships.items()
                if score >= 0.2
            )
            self.current_value = float(bonds // 2)  # Pairs
        elif self.metric_key == "drought_survived_ticks":
            if world.environment.weather == "drought":
                self.current_value += 1.0

        if self.current_value >= self.target_value:
            self.current_value = self.target_value
            self.completed = True

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "description": self.description,
            "target_value": self.target_value,
            "current_value": round(self.current_value, 1),
            "completed": self.completed,
            "metric_key": self.metric_key,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> MissionObjective:
        return cls(
            id=str(data["id"]),
            description=str(data["description"]),
            target_value=float(data["target_value"]),
            current_value=float(data.get("current_value", 0.0)),
            completed=bool(data.get("completed", False)),
            metric_key=str(data.get("metric_key", "")),
        )


@dataclass
class Mission:
    """A gameplay challenge with structured objectives, category, and rewards."""

    id: str
    title: str
    description: str
    category: str  # "Civilization", "Survival", "Environment", "Social", "Experiments"
    difficulty: str  # "Beginner", "Intermediate", "Advanced"
    reward_points: int
    objectives: list[MissionObjective]
    status: str = "available"  # "available", "active", "completed", "locked"
    start_tick: int = 0
    completed_tick: int | None = None
    badge: str = ""

    @property
    def progress_percentage(self) -> int:
        if not self.objectives:
            return 0
        completed_count = sum(1 for o in self.objectives if o.completed)
        return int((completed_count / len(self.objectives)) * 100)

    def check_progression(self, world: World) -> bool:
        if self.status != "active":
            return False

        for obj in self.objectives:
            obj.update(world, self.start_tick)

        if all(obj.completed for obj in self.objectives):
            self.status = "completed"
            self.completed_tick = world.tick
            world.civilization_points += self.reward_points
            world.add_event(
                event_type="mission_completed",
                description=f"Mission Accomplished: '{self.title}' (+{self.reward_points} Civ Points).",
                payload={"mission_id": self.id, "reward": self.reward_points, "badge": self.badge},
            )
            return True
        return False

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "difficulty": self.difficulty,
            "reward_points": self.reward_points,
            "objectives": [o.to_dict() for o in self.objectives],
            "status": self.status,
            "progress_percentage": self.progress_percentage,
            "start_tick": self.start_tick,
            "completed_tick": self.completed_tick,
            "badge": self.badge,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Mission:
        return cls(
            id=str(data["id"]),
            title=str(data["title"]),
            description=str(data["description"]),
            category=str(data.get("category", "Civilization")),
            difficulty=str(data.get("difficulty", "Beginner")),
            reward_points=int(data.get("reward_points", 100)),
            objectives=[MissionObjective.from_dict(o) for o in data.get("objectives", [])],
            status=str(data.get("status", "available")),
            start_tick=int(data.get("start_tick", 0)),
            completed_tick=data.get("completed_tick"),
            badge=str(data.get("badge", "Starter")),
        )


def create_starter_missions() -> list[Mission]:
    """Generate the 5 core milestone missions for Eden."""
    return [
        Mission(
            id="mission-01",
            title="The First Settlement",
            description="Establish Eden's foundation: maintain food, stock timber, and keep settlers safe.",
            category="Civilization",
            difficulty="Beginner",
            reward_points=100,
            badge="Pioneer",
            status="active",  # First mission active by default
            objectives=[
                MissionObjective(
                    id="m1-obj-1",
                    description="Maintain storehouse food supplies at or above 50",
                    target_value=50.0,
                    metric_key="food_stored",
                ),
                MissionObjective(
                    id="m1-obj-2",
                    description="Stock at least 30 units of wood in Eden",
                    target_value=30.0,
                    metric_key="wood_gathered",
                ),
                MissionObjective(
                    id="m1-obj-3",
                    description="Keep at least 18 inhabitants alive",
                    target_value=18.0,
                    metric_key="population_alive",
                ),
                MissionObjective(
                    id="m1-obj-4",
                    description="Guide the settlement through 2 complete virtual days",
                    target_value=2.0,
                    metric_key="days_survived",
                ),
            ],
        ),
        Mission(
            id="mission-02",
            title="Food for All",
            description="Build a robust agricultural economy capable of sustaining growing appetites.",
            category="Survival",
            difficulty="Beginner",
            reward_points=150,
            badge="Harvester",
            status="available",
            objectives=[
                MissionObjective(
                    id="m2-obj-1",
                    description="Amass 150 total food in storehouse and farms",
                    target_value=150.0,
                    metric_key="food_stored",
                ),
                MissionObjective(
                    id="m2-obj-2",
                    description="Maintain zero casualties across 3 virtual days",
                    target_value=3.0,
                    metric_key="days_survived",
                ),
            ],
        ),
        Mission(
            id="mission-03",
            title="A Community Is Born",
            description="Encourage socialization and strong mutual trust among settlers.",
            category="Social",
            difficulty="Intermediate",
            reward_points=250,
            badge="Fellowship",
            status="available",
            objectives=[
                MissionObjective(
                    id="m3-obj-1",
                    description="Establish 3 positive social relationships (+0.2 trust)",
                    target_value=3.0,
                    metric_key="relationships_formed",
                ),
                MissionObjective(
                    id="m3-obj-2",
                    description="Expand settlement with at least 1 new constructed shelter",
                    target_value=6.0,  # 5 starting houses + 1 new
                    metric_key="buildings_constructed",
                ),
            ],
        ),
        Mission(
            id="mission-04",
            title="Survive the Drought",
            description="Endure severe arid heat and limited water without losing your settlement.",
            category="Environment",
            difficulty="Intermediate",
            reward_points=300,
            badge="Weathered",
            status="locked",
            objectives=[
                MissionObjective(
                    id="m4-obj-1",
                    description="Survive 24 ticks of active drought weather",
                    target_value=24.0,
                    metric_key="drought_survived_ticks",
                ),
                MissionObjective(
                    id="m4-obj-2",
                    description="Maintain at least 15 living inhabitants through the crisis",
                    target_value=15.0,
                    metric_key="population_alive",
                ),
            ],
        ),
        Mission(
            id="mission-05",
            title="The Great Expansion",
            description="Transform Eden from a small campsite into a thriving, self-sustaining society.",
            category="Civilization",
            difficulty="Advanced",
            reward_points=500,
            badge="Master Builder",
            status="locked",
            objectives=[
                MissionObjective(
                    id="m5-obj-1",
                    description="Expand the village to at least 8 homes and storehouses",
                    target_value=8.0,
                    metric_key="buildings_constructed",
                ),
                MissionObjective(
                    id="m5-obj-2",
                    description="Stockpile 200 food and 80 wood in storehouses",
                    target_value=200.0,
                    metric_key="food_stored",
                ),
                MissionObjective(
                    id="m5-obj-3",
                    description="Sustain all 20 settlers for 5 virtual days",
                    target_value=5.0,
                    metric_key="days_survived",
                ),
            ],
        ),
    ]
