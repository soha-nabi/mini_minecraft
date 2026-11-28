"""Structured civilization event model."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class SimulationEvent:
    """Event emitted by the simulation engine."""

    id: str
    tick: int
    day: int
    event_type: str
    description: str
    agent_id: int | None = None
    x: int | None = None
    y: int | None = None
    payload: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "tick": self.tick,
            "day": self.day,
            "event_type": self.event_type,
            "description": self.description,
            "agent_id": self.agent_id,
            "x": self.x,
            "y": self.y,
            "payload": dict(self.payload),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> SimulationEvent:
        return cls(
            id=str(data["id"]),
            tick=int(data["tick"]),
            day=int(data.get("day", 1)),
            event_type=str(data["event_type"]),
            description=str(data["description"]),
            agent_id=data.get("agent_id"),
            x=data.get("x"),
            y=data.get("y"),
            payload=dict(data.get("payload", {})),
        )
