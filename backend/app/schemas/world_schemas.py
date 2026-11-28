"""Pydantic schemas for Synthetic World REST API."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field


class CreateWorldRequest(BaseModel):
    name: str = Field(default="Eden", min_length=1, max_length=64)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    width: int = Field(default=32, ge=16, le=64)
    height: int = Field(default=32, ge=16, le=64)


class SpeedRequest(BaseModel):
    speed: float = Field(default=1.0, ge=0.25, le=8.0)


class ResetWorldRequest(BaseModel):
    seed: int | None = Field(default=None, ge=0, le=2_147_483_647)


class WorldActionRequest(BaseModel):
    action_type: Literal[
        "paint_terrain",
        "place_building",
        "trigger_weather",
        "add_resource",
    ]
    x: int | None = None
    y: int | None = None
    terrain: Literal["grassland", "forest", "water", "mountain", "sand", "farmland"] | None = None
    building_kind: Literal["house", "storehouse", "well", "farm_shed"] | None = None
    weather: Literal["clear", "rain", "drought"] | None = None
    resource_kind: Literal["food", "water", "wood"] | None = None
    amount: int = Field(default=50, ge=1, le=500)


class ImportWorldRequest(BaseModel):
    world: dict[str, Any]
