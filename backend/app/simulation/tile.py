"""Tile and building models for the simulation grid."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

TERRAIN_TYPES = ("grassland", "forest", "water", "mountain", "sand", "farmland")
PASSABLE_TERRAIN = frozenset({"grassland", "forest", "sand", "farmland"})

TERRAIN_MOVE_COST: dict[str, float] = {
    "grassland": 1.0,
    "sand": 1.1,
    "farmland": 1.05,
    "forest": 1.35,
}


@dataclass
class Tile:
    """Single tile in the structured world grid."""

    x: int
    y: int
    terrain: str
    fertility: float = 0.5
    elevation: float = 0.0
    moisture: float = 0.5
    resource: dict[str, float] = field(default_factory=dict)
    building_id: str | None = None
    road: bool = False

    @property
    def passable(self) -> bool:
        """Return whether inhabitants can walk onto this tile."""
        return self.terrain in PASSABLE_TERRAIN

    def move_cost(self) -> float:
        """Return pathfinding traversal cost for this tile."""
        if self.road:
            return 0.7
        return TERRAIN_MOVE_COST.get(self.terrain, 999.0)

    def to_dict(self) -> dict[str, Any]:
        return {
            "x": self.x,
            "y": self.y,
            "terrain": self.terrain,
            "fertility": self.fertility,
            "elevation": self.elevation,
            "moisture": self.moisture,
            "resource": dict(self.resource),
            "building_id": self.building_id,
            "road": self.road,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Tile:
        return cls(
            x=int(data["x"]),
            y=int(data["y"]),
            terrain=str(data["terrain"]),
            fertility=float(data.get("fertility", 0.5)),
            elevation=float(data.get("elevation", 0.0)),
            moisture=float(data.get("moisture", 0.5)),
            resource={k: float(v) for k, v in data.get("resource", {}).items()},
            building_id=data.get("building_id"),
            road=bool(data.get("road", False)),
        )


@dataclass
class Building:
    """Structure placed on a tile within a settlement."""

    id: str
    kind: str  # "house", "storehouse", "well", "farm_shed"
    x: int
    y: int
    owner_id: int | None = None
    durability: float = 100.0

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "kind": self.kind,
            "x": self.x,
            "y": self.y,
            "owner_id": self.owner_id,
            "durability": round(self.durability, 1),
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Building:
        return cls(
            id=str(data["id"]),
            kind=str(data["kind"]),
            x=int(data["x"]),
            y=int(data["y"]),
            owner_id=data.get("owner_id"),
            durability=float(data.get("durability", 100.0)),
        )
