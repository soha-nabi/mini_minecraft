"""Inhabitant agent model."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class AgentTraits:
    """Psychological and behavioral disposition vectors in [0.0, 1.0]."""

    industriousness: float = 0.5  # Work stamina & drive vs early rest
    sociability: float = 0.5      # Cooperation & socializing drive
    caution: float = 0.5          # Risk aversion vs adventurous exploration
    ambition: float = 0.5         # Propensity to build, specialize, and upgrade

    def to_dict(self) -> dict[str, float]:
        return {
            "industriousness": round(self.industriousness, 2),
            "sociability": round(self.sociability, 2),
            "caution": round(self.caution, 2),
            "ambition": round(self.ambition, 2),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> AgentTraits:
        if not data:
            return cls()
        return cls(
            industriousness=float(data.get("industriousness", 0.5)),
            sociability=float(data.get("sociability", 0.5)),
            caution=float(data.get("caution", 0.5)),
            ambition=float(data.get("ambition", 0.5)),
        )


@dataclass
class AgentSkills:
    """Proficiency levels in key trades [0 to 100]."""

    farming: float = 5.0
    woodcutting: float = 5.0
    building: float = 5.0
    foraging: float = 5.0

    def get(self, skill_name: str) -> float:
        return getattr(self, skill_name, 5.0)

    def gain_xp(self, skill_name: str, xp: float = 0.8) -> None:
        if hasattr(self, skill_name):
            val = getattr(self, skill_name)
            setattr(self, skill_name, min(100.0, val + xp))

    def to_dict(self) -> dict[str, float]:
        return {
            "farming": round(self.farming, 1),
            "woodcutting": round(self.woodcutting, 1),
            "building": round(self.building, 1),
            "foraging": round(self.foraging, 1),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> AgentSkills:
        if not data:
            return cls()
        return cls(
            farming=float(data.get("farming", 5.0)),
            woodcutting=float(data.get("woodcutting", 5.0)),
            building=float(data.get("building", 5.0)),
            foraging=float(data.get("foraging", 5.0)),
        )


@dataclass
class Agent:
    """Autonomous inhabitant of a synthetic world (Eden 0.2)."""

    id: int
    name: str
    x: int
    y: int
    role: str = "settler"
    traits: AgentTraits = field(default_factory=AgentTraits)
    skills: AgentSkills = field(default_factory=AgentSkills)
    schedule_routine: str = "labor"  # morning_labor | midday_trade | evening_social | night_rest
    prev_x: int | None = None
    prev_y: int | None = None
    health: float = 100.0
    energy: float = 100.0
    hunger: float = 10.0
    thirst: float = 10.0
    inventory: dict[str, int] = field(
        default_factory=lambda: {"food": 5, "wood": 1, "stone": 0}
    )
    goal: str = "explore"
    current_action: str = "idle"
    action_reason: str = "Settling into Eden"
    target: tuple[int, int] | None = None
    home_id: str | None = None
    alive: bool = True
    color_index: int = 0
    memory: list[str] = field(default_factory=list)
    relationships: dict[str, float] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if self.prev_x is None:
            self.prev_x = self.x
        if self.prev_y is None:
            self.prev_y = self.y

    def remember(self, note: str, limit: int = 12) -> None:
        """Append a short memory entry while keeping bounded history."""
        self.memory.append(note)
        if len(self.memory) > limit:
            del self.memory[: len(self.memory) - limit]

    def adjust_relationship(self, other_id: int, delta: float) -> None:
        key = str(other_id)
        current = self.relationships.get(key, 0.0)
        self.relationships[key] = round(max(-1.0, min(1.0, current + delta)), 3)

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "role": self.role,
            "traits": self.traits.to_dict(),
            "skills": self.skills.to_dict(),
            "schedule_routine": self.schedule_routine,
            "x": self.x,
            "y": self.y,
            "prev_x": self.prev_x if self.prev_x is not None else self.x,
            "prev_y": self.prev_y if self.prev_y is not None else self.y,
            "health": self.health,
            "energy": self.energy,
            "hunger": self.hunger,
            "thirst": self.thirst,
            "inventory": dict(self.inventory),
            "goal": self.goal,
            "current_action": self.current_action,
            "action_reason": self.action_reason,
            "target": list(self.target) if self.target is not None else None,
            "home_id": self.home_id,
            "alive": self.alive,
            "color_index": self.color_index,
            "memory": list(self.memory),
            "relationships": dict(self.relationships),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Agent:
        target_raw = data.get("target")
        target = (
            (int(target_raw[0]), int(target_raw[1]))
            if isinstance(target_raw, (list, tuple)) and len(target_raw) == 2
            else None
        )
        return cls(
            id=int(data["id"]),
            name=str(data["name"]),
            role=str(data.get("role", "settler")),
            traits=AgentTraits.from_dict(data.get("traits")),
            skills=AgentSkills.from_dict(data.get("skills")),
            schedule_routine=str(data.get("schedule_routine", "labor")),
            x=int(data["x"]),
            y=int(data["y"]),
            prev_x=int(data.get("prev_x", data["x"])),
            prev_y=int(data.get("prev_y", data["y"])),
            health=float(data.get("health", 100.0)),
            energy=float(data.get("energy", 100.0)),
            hunger=float(data.get("hunger", 0.0)),
            thirst=float(data.get("thirst", 0.0)),
            inventory={k: int(v) for k, v in data.get("inventory", {}).items()},
            goal=str(data.get("goal", "explore")),
            current_action=str(data.get("current_action", "idle")),
            action_reason=str(data.get("action_reason", "")),
            target=target,
            home_id=data.get("home_id"),
            alive=bool(data.get("alive", True)),
            color_index=int(data.get("color_index", 0)),
            memory=list(data.get("memory", [])),
            relationships={
                str(k): float(v) for k, v in data.get("relationships", {}).items()
            },
        )
