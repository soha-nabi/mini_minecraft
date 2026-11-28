"""World management, simulation loop runner, and snapshot persistence."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
import logging
from typing import Any
from uuid import uuid4

from fastapi import WebSocket

from app.schemas.world_schemas import WorldActionRequest
from app.simulation import Building, SimulationEngine, World, generate_eden_world
from app.simulation.resources import sync_world_totals

logger = logging.getLogger(__name__)


@dataclass
class WorldRuntime:
    """In-memory runtime wrapper for a simulated world."""

    world: World
    engine: SimulationEngine
    running: bool = False
    speed: float = 1.0
    task: asyncio.Task[None] | None = None
    subscribers: set[WebSocket] = field(default_factory=set)


class WorldManager:
    """Authoritative manager for active worlds, tick loops, and WebSocket broadcasts."""

    def __init__(self) -> None:
        self._runtimes: dict[str, WorldRuntime] = {}

    def ensure_default_eden(self) -> WorldRuntime:
        if "eden-001" not in self._runtimes:
            world = generate_eden_world(world_id="eden-001", name="Eden", width=32, height=32, seed=42)
            self._runtimes["eden-001"] = WorldRuntime(
                world=world,
                engine=SimulationEngine(world),
            )
        return self._runtimes["eden-001"]

    def list_worlds(self) -> list[dict[str, Any]]:
        return [
            {
                "id": rt.world.id,
                "name": rt.world.name,
                "width": rt.world.width,
                "height": rt.world.height,
                "seed": rt.world.seed,
                "tick": rt.world.tick,
                "population": sum(1 for a in rt.world.agents if a.alive),
                "food": rt.world.food,
                "water": rt.world.water,
                "wood": rt.world.wood,
                "running": rt.running,
                "speed": rt.speed,
                "environment": rt.world.environment.to_dict(),
            }
            for rt in self._runtimes.values()
        ]

    def get_runtime(self, world_id: str) -> WorldRuntime | None:
        return self._runtimes.get(world_id)

    def create_world(self, name: str, seed: int, width: int = 32, height: int = 32) -> WorldRuntime:
        world_id = f"{name.lower().replace(' ', '-')[:16]}-{uuid4().hex[:6]}"
        world = generate_eden_world(
            world_id=world_id,
            name=name,
            width=width,
            height=height,
            seed=seed,
        )
        rt = WorldRuntime(world=world, engine=SimulationEngine(world))
        self._runtimes[world_id] = rt
        return rt

    async def reset_world(self, world_id: str, seed: int | None = None) -> WorldRuntime | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None
        await self.pause(world_id)
        new_seed = rt.world.seed if seed is None else seed
        fresh = generate_eden_world(
            world_id=rt.world.id,
            name=rt.world.name,
            width=rt.world.width,
            height=rt.world.height,
            seed=new_seed,
        )
        rt.world = fresh
        rt.engine = SimulationEngine(fresh)
        await self.broadcast(world_id, self.serialize_full_state(rt))
        return rt

    def serialize_full_state(self, rt: WorldRuntime) -> dict[str, Any]:
        payload = rt.world.to_dict()
        payload["type"] = "world_snapshot"
        payload["running"] = rt.running
        payload["speed"] = rt.speed
        return payload

    def export_world(self, world_id: str) -> dict[str, Any] | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None
        return {
            "format": "synthetic-world/v0.1",
            "world": rt.world.to_dict(),
        }

    async def import_world(self, world_data: dict[str, Any]) -> WorldRuntime:
        inner = world_data.get("world", world_data)
        restored = World.from_dict(inner)
        existing = self._runtimes.get(restored.id)
        if existing is not None:
            await self.pause(restored.id)
            existing.world = restored
            existing.engine = SimulationEngine(restored)
            await self.broadcast(restored.id, self.serialize_full_state(existing))
            return existing

        rt = WorldRuntime(world=restored, engine=SimulationEngine(restored))
        self._runtimes[restored.id] = rt
        return rt

    async def start(self, world_id: str) -> WorldRuntime | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None
        if not rt.running:
            rt.running = True
            rt.task = asyncio.create_task(self._run_loop(world_id))
            await self.broadcast(
                world_id,
                {"type": "simulation_status", "world_id": world_id, "running": True, "speed": rt.speed},
            )
        return rt

    async def pause(self, world_id: str) -> WorldRuntime | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None
        rt.running = False
        if rt.task is not None:
            rt.task.cancel()
            try:
                await rt.task
            except asyncio.CancelledError:
                pass
            rt.task = None
        await self.broadcast(
            world_id,
            {"type": "simulation_status", "world_id": world_id, "running": False, "speed": rt.speed},
        )
        return rt

    async def set_speed(self, world_id: str, speed: float) -> WorldRuntime | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None
        rt.speed = speed
        await self.broadcast(
            world_id,
            {"type": "simulation_status", "world_id": world_id, "running": rt.running, "speed": rt.speed},
        )
        return rt

    async def step_once(self, world_id: str) -> dict[str, Any] | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None
        update = rt.engine.step()
        update["running"] = rt.running
        update["speed"] = rt.speed
        await self.broadcast(world_id, update)
        return update

    async def apply_action(self, world_id: str, req: WorldActionRequest) -> dict[str, Any] | None:
        rt = self._runtimes.get(world_id)
        if rt is None:
            return None

        world = rt.world
        changed_tiles: list[dict[str, Any]] = []
        event_desc = ""

        if req.action_type == "paint_terrain" and req.x is not None and req.y is not None and req.terrain:
            tile = world.tile_at(req.x, req.y)
            if tile is not None:
                tile.terrain = req.terrain
                tile.road = False
                if req.terrain == "water":
                    tile.building_id = None
                    tile.resource = {}
                    tile.moisture = 1.0
                elif req.terrain == "mountain":
                    tile.building_id = None
                    tile.resource = {"stone": 20.0}
                elif req.terrain == "forest":
                    tile.resource = {"wood": 18.0}
                elif req.terrain == "farmland":
                    tile.fertility = 0.92
                    tile.resource = {"food": 18.0}
                elif req.terrain == "grassland":
                    tile.resource = {"food": 3.0}
                changed_tiles.append(tile.to_dict())
                event_desc = f"Terrain at ({tile.x}, {tile.y}) reshaped to {req.terrain}."

        elif req.action_type == "place_building" and req.x is not None and req.y is not None and req.building_kind:
            tile = world.tile_at(req.x, req.y)
            if tile is not None and tile.passable and tile.building_id is None:
                bld_id = f"bld-{req.building_kind}-{len(world.buildings) + 1}"
                building = Building(id=bld_id, kind=req.building_kind, x=tile.x, y=tile.y)
                world.buildings.append(building)
                tile.terrain = "grassland"
                tile.road = False
                tile.resource = {}
                tile.building_id = bld_id
                changed_tiles.append(tile.to_dict())
                event_desc = f"Placed a new {req.building_kind} at ({tile.x}, {tile.y})."

        elif req.action_type == "trigger_weather" and req.weather:
            world.environment.weather = req.weather
            world.environment.forced_weather_ticks = 24 if req.weather != "clear" else 0
            event_desc = f"World weather set to {req.weather}."

        elif req.action_type == "add_resource" and req.resource_kind:
            if req.resource_kind == "food":
                world.storehouse_food += req.amount
            elif req.resource_kind == "water":
                world.water = min(999, world.water + req.amount)
            elif req.resource_kind == "wood":
                world.storehouse_wood += req.amount
            event_desc = f"Added {req.amount} {req.resource_kind} to Eden reserves."

        sync_world_totals(world)
        events = []
        if event_desc:
            evt = world.add_event(
                event_type="world_intervention",
                description=event_desc,
                x=req.x,
                y=req.y,
            )
            events.append(evt.to_dict())

        message = {
            "type": "world_action",
            "world_id": world.id,
            "tick": world.tick,
            "food": world.food,
            "water": world.water,
            "wood": world.wood,
            "storehouse_food": world.storehouse_food,
            "storehouse_wood": world.storehouse_wood,
            "environment": world.environment.to_dict(),
            "buildings": [b.to_dict() for b in world.buildings],
            "changed_tiles": changed_tiles,
            "events": events,
        }
        await self.broadcast(world_id, message)
        return message

    async def broadcast(self, world_id: str, message: dict[str, Any]) -> None:
        rt = self._runtimes.get(world_id)
        if rt is None or not rt.subscribers:
            return
        stale: list[WebSocket] = []
        for ws in list(rt.subscribers):
            try:
                await ws.send_json(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            rt.subscribers.discard(ws)

    async def _run_loop(self, world_id: str) -> None:
        try:
            while True:
                rt = self._runtimes.get(world_id)
                if rt is None or not rt.running:
                    break
                interval = max(0.125, 1.0 / max(0.25, rt.speed))
                await asyncio.sleep(interval)
                if not rt.running:
                    break
                update = rt.engine.step()
                update["running"] = rt.running
                update["speed"] = rt.speed
                await self.broadcast(world_id, update)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Simulation loop crashed for world %s", world_id)
            rt = self._runtimes.get(world_id)
            if rt is not None:
                rt.running = False

    async def shutdown(self) -> None:
        for world_id in list(self._runtimes.keys()):
            await self.pause(world_id)


world_manager = WorldManager()
