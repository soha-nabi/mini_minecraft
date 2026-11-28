"""World model and Eden 0.1 deterministic map generator."""

from __future__ import annotations

from dataclasses import dataclass, field
import math
from random import Random
from typing import Any

from .agent import Agent, AgentSkills, AgentTraits
from .environment import EnvironmentState
from .events import SimulationEvent
from .missions import Mission, create_starter_missions
from .resources import sync_world_totals
from .tile import Building, Tile

EDEN_INHABITANTS: list[tuple[str, str]] = [
    ("Alden", "farmer"),
    ("Bryn", "builder"),
    ("Cora", "forager"),
    ("Dorian", "woodcutter"),
    ("Elara", "farmer"),
    ("Finn", "scout"),
    ("Greta", "builder"),
    ("Hale", "woodcutter"),
    ("Iris", "forager"),
    ("Jasper", "farmer"),
    ("Kael", "scout"),
    ("Lyra", "forager"),
    ("Milo", "woodcutter"),
    ("Nora", "builder"),
    ("Orin", "farmer"),
    ("Petra", "forager"),
    ("Rowan", "scout"),
    ("Sera", "farmer"),
    ("Theo", "woodcutter"),
    ("Vera", "builder"),
]


@dataclass
class World:
    """Complete authoritative state of a synthetic civilization."""

    id: str
    name: str
    width: int
    height: int
    seed: int
    tick: int = 0
    food: int = 0
    water: int = 620
    wood: int = 0
    storehouse_food: int = 120
    storehouse_wood: int = 60
    civilization_points: int = 0
    tiles: list[list[Tile]] = field(default_factory=list)
    buildings: list[Building] = field(default_factory=list)
    agents: list[Agent] = field(default_factory=list)
    environment: EnvironmentState = field(default_factory=EnvironmentState)
    events: list[SimulationEvent] = field(default_factory=list)
    missions: list[Mission] = field(default_factory=list)
    rng_state: Any = None
    event_seq: int = 0

    def next_event_id(self) -> str:
        self.event_seq += 1
        return f"evt-{self.tick}-{self.event_seq}"

    def add_event(
        self,
        event_type: str,
        description: str,
        agent_id: int | None = None,
        x: int | None = None,
        y: int | None = None,
        payload: dict[str, Any] | None = None,
        max_events: int = 250,
    ) -> SimulationEvent:
        evt = SimulationEvent(
            id=self.next_event_id(),
            tick=self.tick,
            day=self.environment.day,
            event_type=event_type,
            description=description,
            agent_id=agent_id,
            x=x,
            y=y,
            payload=payload or {},
        )
        self.events.append(evt)
        if len(self.events) > max_events:
            del self.events[: len(self.events) - max_events]
        return evt

    def tile_at(self, x: int, y: int) -> Tile | None:
        if 0 <= x < self.width and 0 <= y < self.height:
            return self.tiles[y][x]
        return None

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "width": self.width,
            "height": self.height,
            "seed": self.seed,
            "tick": self.tick,
            "food": self.food,
            "water": self.water,
            "wood": self.wood,
            "storehouse_food": self.storehouse_food,
            "storehouse_wood": self.storehouse_wood,
            "civilization_points": self.civilization_points,
            "population": sum(1 for a in self.agents if a.alive),
            "tiles": [[tile.to_dict() for tile in row] for row in self.tiles],
            "buildings": [b.to_dict() for b in self.buildings],
            "agents": [a.to_dict() for a in self.agents],
            "environment": self.environment.to_dict(),
            "events": [e.to_dict() for e in self.events],
            "missions": [m.to_dict() for m in self.missions],
            "rng_state": _serialize_rng_state(self.rng_state),
            "event_seq": self.event_seq,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> World:
        tiles = [
            [Tile.from_dict(cell) for cell in row]
            for row in data["tiles"]
        ]
        world = cls(
            id=str(data["id"]),
            name=str(data["name"]),
            width=int(data["width"]),
            height=int(data["height"]),
            seed=int(data["seed"]),
            tick=int(data.get("tick", 0)),
            food=int(data.get("food", 0)),
            water=int(data.get("water", 620)),
            wood=int(data.get("wood", 0)),
            storehouse_food=int(data.get("storehouse_food", 120)),
            storehouse_wood=int(data.get("storehouse_wood", 60)),
            civilization_points=int(data.get("civilization_points", 0)),
            tiles=tiles,
            buildings=[Building.from_dict(b) for b in data.get("buildings", [])],
            agents=[Agent.from_dict(a) for a in data.get("agents", [])],
            environment=EnvironmentState.from_dict(data.get("environment", {})),
            events=[SimulationEvent.from_dict(e) for e in data.get("events", [])],
            missions=[Mission.from_dict(m) for m in data.get("missions", [])] if "missions" in data else create_starter_missions(),
            rng_state=_deserialize_rng_state(data.get("rng_state")),
            event_seq=int(data.get("event_seq", 0)),
        )
        sync_world_totals(world)
        return world


def _serialize_rng_state(state: Any) -> Any:
    if state is None:
        return None
    version, internal, gauss = state
    return [version, list(internal), gauss]


def _deserialize_rng_state(raw: Any) -> Any:
    if raw is None:
        return None
    version, internal, gauss = raw
    return (int(version), tuple(int(v) for v in internal), gauss)


def generate_eden_world(
    world_id: str = "eden-001",
    name: str = "Eden",
    width: int = 32,
    height: int = 32,
    seed: int = 42,
) -> World:
    """Create the initial 32x32 Eden civilization deterministically from `seed`."""
    rng = Random(seed)
    tiles: list[list[Tile]] = []

    # Precompute winding river x-center for each y
    river_centers: list[int] = []
    phase_offset = rng.uniform(0.0, math.pi)
    for y in range(height):
        cx = int(round(10.0 + 2.2 * math.sin(y * 0.24 + phase_offset)))
        river_centers.append(max(4, min(width - 6, cx)))

    for y in range(height):
        row: list[Tile] = []
        rx = river_centers[y]
        for x in range(width):
            elevation = 0.2 + 0.08 * math.sin(x * 0.35) * math.cos(y * 0.35)
            terrain = "grassland"
            fertility = 0.55 + rng.uniform(-0.08, 0.12)
            moisture = 0.5
            resource: dict[str, float] = {}

            # Mountain range in north-east corner
            mountain_score = (x - (width - 6)) ** 2 + (y - 4) ** 2
            if mountain_score <= 22 or (x >= width - 4 and y <= 9 and rng.random() < 0.72):
                terrain = "mountain"
                elevation = 0.85 + rng.uniform(0.0, 0.15)
                fertility = 0.05
                moisture = 0.2
                resource = {"stone": float(rng.randint(15, 30))}
            # River & sandy banks
            elif abs(x - rx) <= 1 and not (14 <= y <= 16 and x == rx + 1):
                terrain = "water"
                elevation = -0.2
                fertility = 0.0
                moisture = 1.0
            elif abs(x - rx) == 2:
                terrain = "sand"
                elevation = 0.05
                fertility = 0.35
                moisture = 0.8
            else:
                # Forest groves on western ridge and southern-east flank
                west_grove = x <= 6 and y >= 5 and rng.random() < 0.62
                east_grove = x >= 22 and y >= 15 and rng.random() < 0.58
                north_grove = 14 <= x <= 23 and y <= 7 and rng.random() < 0.55
                if west_grove or east_grove or north_grove:
                    terrain = "forest"
                    elevation = 0.32 + rng.uniform(0.0, 0.12)
                    fertility = 0.65
                    moisture = 0.62
                    resource = {"wood": float(rng.randint(12, 22))}
                else:
                    # Fertile central valley grassland
                    dist_center = math.hypot(x - 18, y - 16)
                    if dist_center < 9:
                        fertility = min(0.95, 0.72 + rng.uniform(0.0, 0.18))
                        resource = {"food": float(rng.randint(2, 5))}

            row.append(
                Tile(
                    x=x,
                    y=y,
                    terrain=terrain,
                    fertility=fertility,
                    elevation=elevation,
                    moisture=moisture,
                    resource=resource,
                )
            )
        tiles.append(row)

    # Carve central settlement clearing + farmland plots (around x=15..21, y=13..20)
    farm_coords = [
        (15, 18), (16, 18), (17, 18),
        (15, 19), (16, 19), (17, 19),
        (19, 18), (20, 18), (19, 19), (20, 19),
    ]
    for fx, fy in farm_coords:
        t = tiles[fy][fx]
        t.terrain = "farmland"
        t.fertility = 0.92
        t.moisture = 0.72
        t.resource = {"food": 18.0}

    road_coords = [
        (15, 15), (16, 15), (17, 15), (18, 15), (19, 15), (20, 15),
        (17, 13), (17, 14), (17, 16), (17, 17),
    ]
    for rdx, rdy in road_coords:
        t = tiles[rdy][rdx]
        if t.terrain != "water":
            t.terrain = "grassland"
            t.road = True
            t.resource = {}

    # Settlement buildings
    buildings: list[Building] = [
        Building(id="bld-storehouse", kind="storehouse", x=18, y=14),
        Building(id="bld-well", kind="well", x=16, y=16),
        Building(id="bld-house-1", kind="house", x=15, y=14, owner_id=1),
        Building(id="bld-house-2", kind="house", x=16, y=13, owner_id=2),
        Building(id="bld-house-3", kind="house", x=19, y=14, owner_id=3),
        Building(id="bld-house-4", kind="house", x=20, y=16, owner_id=4),
        Building(id="bld-house-5", kind="house", x=15, y=16, owner_id=5),
    ]
    for b in buildings:
        tile = tiles[b.y][b.x]
        tile.terrain = "grassland"
        tile.road = False
        tile.resource = {}
        tile.building_id = b.id

    # Spawn 20 inhabitants around the settlement
    agents: list[Agent] = []
    spawn_spots = [
        (15, 15), (16, 15), (17, 15), (18, 15), (19, 15),
        (20, 15), (17, 14), (17, 16), (17, 17), (18, 16),
        (18, 17), (16, 17), (14, 15), (14, 16), (21, 15),
        (16, 14), (19, 16), (15, 17), (18, 13), (19, 13),
    ]
    house_ids = ["bld-house-1", "bld-house-2", "bld-house-3", "bld-house-4", "bld-house-5"]
    for idx, (agent_name, role) in enumerate(EDEN_INHABITANTS, start=1):
        sx, sy = spawn_spots[(idx - 1) % len(spawn_spots)]
        if not tiles[sy][sx].passable:
            sx, sy = 17, 15
        home_id = house_ids[(idx - 1) % len(house_ids)] if idx <= 12 else None

        # Distinct personality traits based on role and seed
        traits = AgentTraits(
            industriousness=round(rng.uniform(0.45, 0.95), 2),
            sociability=round(rng.uniform(0.35, 0.90), 2),
            caution=round(rng.uniform(0.30, 0.85), 2),
            ambition=round(rng.uniform(0.40, 0.90), 2),
        )

        # Baseline trade proficiencies
        skills = AgentSkills(
            farming=25.0 if role == "farmer" else rng.uniform(4.0, 10.0),
            woodcutting=25.0 if role == "woodcutter" else rng.uniform(4.0, 10.0),
            building=25.0 if role == "builder" else rng.uniform(4.0, 10.0),
            foraging=25.0 if role in ("forager", "scout") else rng.uniform(4.0, 10.0),
        )

        agents.append(
            Agent(
                id=idx,
                name=agent_name,
                role=role,
                traits=traits,
                skills=skills,
                schedule_routine="morning_labor",
                x=sx,
                y=sy,
                health=100.0,
                energy=rng.uniform(78.0, 100.0),
                hunger=rng.uniform(8.0, 26.0),
                thirst=rng.uniform(8.0, 28.0),
                inventory={
                    "food": rng.randint(4, 6),
                    "wood": rng.randint(1, 3),
                    "stone": 0,
                },
                home_id=home_id,
                color_index=(idx - 1) % 6,
                memory=[f"Arrived at Eden settlement ({role})"],
            )
        )

    world = World(
        id=world_id,
        name=name,
        width=width,
        height=height,
        seed=seed,
        tick=0,
        water=620,
        storehouse_food=140,
        storehouse_wood=55,
        civilization_points=0,
        tiles=tiles,
        buildings=buildings,
        agents=agents,
        environment=EnvironmentState(),
        missions=create_starter_missions(),
        rng_state=rng.getstate(),
    )
    sync_world_totals(world)
    # Evaluate initial active mission states on world creation
    for m in world.missions:
        m.check_progression(world)
    world.add_event(
        event_type="world_created",
        description=f"Eden initialized with {len(agents)} inhabitants and {len(buildings)} settlement structures.",
    )
    return world
