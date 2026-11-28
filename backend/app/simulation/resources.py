"""Resource regeneration and economy aggregation."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .world import World


def regenerate_resources(world: World) -> None:
    """Update tile fertility, moisture, and natural resource regeneration per tick."""
    env = world.environment
    weather_mult = 1.45 if env.weather == "rain" else (0.3 if env.weather == "drought" else 1.0)
    daylight_mult = 1.15 if env.phase in ("dawn", "day") else 0.7

    for row in world.tiles:
        for tile in row:
            if tile.terrain == "water":
                tile.moisture = 1.0
                continue

            if env.weather == "rain":
                tile.moisture = min(1.0, tile.moisture + 0.02)
            elif env.weather == "drought":
                tile.moisture = max(0.08, tile.moisture - 0.015)

            if tile.terrain == "farmland":
                current = tile.resource.get("food", 0.0)
                cap = 26.0
                if current < cap:
                    growth = 0.22 * tile.fertility * weather_mult * daylight_mult
                    tile.resource["food"] = min(cap, current + growth)
            elif tile.terrain == "grassland":
                current = tile.resource.get("food", 0.0)
                cap = 8.0 * tile.fertility
                if current < cap:
                    tile.resource["food"] = min(cap, current + 0.03 * weather_mult)
            elif tile.terrain == "forest":
                current = tile.resource.get("wood", 0.0)
                cap = 24.0
                if current < cap:
                    tile.resource["wood"] = min(cap, current + 0.08 * weather_mult)

    # River & rainfall replenish shared settlement water reserve slowly
    if env.weather == "rain":
        world.water = min(900, world.water + 4)
    elif env.weather == "drought":
        world.water = max(0, world.water - 2)
    else:
        world.water = min(750, world.water + 1)


def sync_world_totals(world: World) -> None:
    """Keep aggregate world food/wood metrics aligned with tile + reserve totals."""
    tile_food = sum(
        int(tile.resource.get("food", 0.0))
        for row in world.tiles
        for tile in row
    )
    carried_food = sum(a.inventory.get("food", 0) for a in world.agents if a.alive)
    world.food = max(0, world.storehouse_food + tile_food + carried_food)

    tile_wood = sum(
        int(tile.resource.get("wood", 0.0))
        for row in world.tiles
        for tile in row
    )
    carried_wood = sum(a.inventory.get("wood", 0) for a in world.agents if a.alive)
    world.wood = max(0, world.storehouse_wood + tile_wood + carried_wood)
