"""Deterministic tick-by-tick simulation engine."""

from __future__ import annotations

from random import Random
from typing import Any

from .agent import Agent
from .decisions import evaluate_agent_decision
from .pathfinding import find_path, is_adjacent_to_terrain, manhattan
from .resources import regenerate_resources, sync_world_totals
from .tile import Building
from .world import World


class SimulationEngine:
    """Executes deterministic simulation ticks over a World state."""

    def __init__(self, world: World):
        self.world = world
        self.random = Random(world.seed)
        if world.rng_state is not None:
            self.random.setstate(world.rng_state)

    def _update_needs(self, agent: Agent) -> None:
        is_resting = agent.current_action == "rest"
        drought_penalty = 1.25 if self.world.environment.weather == "drought" else 1.0

        agent.hunger = min(100.0, agent.hunger + (0.9 if is_resting else 1.7))
        agent.thirst = min(
            100.0, agent.thirst + (1.2 if is_resting else 2.2) * drought_penalty
        )
        agent.energy = max(0.0, agent.energy - (0.0 if is_resting else 1.35))

        if agent.hunger >= 95.0:
            agent.health = max(0.0, agent.health - 2.5)
        elif agent.thirst >= 95.0:
            agent.health = max(0.0, agent.health - 3.2)
        elif agent.hunger < 65.0 and agent.thirst < 65.0 and agent.energy > 40.0:
            agent.health = min(100.0, agent.health + 0.4)

        if agent.health <= 0.0:
            agent.alive = False
            agent.current_action = "fallen"
            agent.action_reason = "Perished from hardship"
            self.world.add_event(
                event_type="agent_died",
                description=f"{agent.name} perished in Eden.",
                agent_id=agent.id,
                x=agent.x,
                y=agent.y,
            )

    def _move_one_step(self, agent: Agent, target: tuple[int, int]) -> bool:
        """Move `agent` one passable tile closer to `target` via A*.

        Returns True if the agent is now at `target`.
        """
        pos = (agent.x, agent.y)
        if pos == target:
            return True

        path = find_path(
            self.world.tiles,
            self.world.width,
            self.world.height,
            pos,
            target,
        )
        if not path:
            return False

        nx, ny = path[0]
        if self.world.tiles[ny][nx].passable:
            agent.x = nx
            agent.y = ny
            agent.energy = max(0.0, agent.energy - 0.5)
        return (agent.x, agent.y) == target

    def _execute_action(self, agent: Agent, action: str, target: tuple[int, int] | None) -> None:
        if target is not None and (agent.x, agent.y) != target:
            arrived = self._move_one_step(agent, target)
            if not arrived:
                return

        tile = self.world.tiles[agent.y][agent.x]

        if action == "drink":
            near_river = is_adjacent_to_terrain(
                self.world.tiles, agent.x, agent.y, self.world.width, self.world.height, "water"
            )
            if near_river:
                agent.thirst = max(0.0, agent.thirst - 48.0)
                agent.remember("Drank fresh water from the river")
            elif self.world.water > 0:
                drawn = min(8, self.world.water)
                self.world.water -= drawn
                agent.thirst = max(0.0, agent.thirst - drawn * 5.0)
                agent.remember("Drank from the settlement well")

        elif action == "eat":
            if agent.inventory.get("food", 0) > 0:
                agent.inventory["food"] -= 1
                agent.hunger = max(0.0, agent.hunger - 42.0)
                agent.remember("Ate carried rations")
            elif self.world.storehouse_food > 0:
                taken = min(2, self.world.storehouse_food)
                self.world.storehouse_food -= taken
                agent.hunger = max(0.0, agent.hunger - 40.0)
                if taken > 1:
                    agent.inventory["food"] = agent.inventory.get("food", 0) + (taken - 1)
                agent.remember("Ate provisions from the storehouse")

        elif action == "rest":
            at_home = (
                agent.home_id is not None
                and tile.building_id == agent.home_id
            )
            recovery = 20.0 if at_home else 13.0
            agent.energy = min(100.0, agent.energy + recovery)

        elif action == "gather_food":
            available = tile.resource.get("food", 0.0)
            if available >= 1.0:
                skill = agent.skills.farming if agent.role == "farmer" else agent.skills.foraging
                harvest = min(4, max(1, int(available * (1.0 + skill / 100.0))))
                tile.resource["food"] = max(0.0, available - harvest)
                agent.inventory["food"] = agent.inventory.get("food", 0) + harvest
                agent.skills.gain_xp("farming" if agent.role == "farmer" else "foraging", 0.9)
                # Share surplus with settlement storehouse
                if agent.inventory["food"] > 6:
                    deposit = agent.inventory["food"] - 4
                    agent.inventory["food"] -= deposit
                    self.world.storehouse_food += deposit
                agent.remember(f"Harvested {harvest} food at ({agent.x}, {agent.y})")
                if self.random.random() < 0.25:
                    self.world.add_event(
                        event_type="resource_gathered",
                        description=f"{agent.name} ({agent.role}) harvested {harvest} food.",
                        agent_id=agent.id,
                        x=agent.x,
                        y=agent.y,
                    )

        elif action == "gather_wood":
            available = tile.resource.get("wood", 0.0)
            if available >= 1.0:
                skill = agent.skills.woodcutting
                harvest = min(3, max(1, int(available * (1.0 + skill / 100.0))))
                tile.resource["wood"] = max(0.0, available - harvest)
                agent.inventory["wood"] = agent.inventory.get("wood", 0) + harvest
                agent.skills.gain_xp("woodcutting", 0.9)
                if agent.inventory["wood"] > 7:
                    deposit = agent.inventory["wood"] - 5
                    agent.inventory["wood"] -= deposit
                    self.world.storehouse_wood += deposit
                agent.remember(f"Cut {harvest} timber in the forest")

        elif action == "build_shelter":
            can_build = (
                agent.inventory.get("wood", 0) >= 5
                or (self.world.storehouse_wood >= 10 and agent.role == "builder")
            )
            if (
                can_build
                and tile.terrain == "grassland"
                and tile.building_id is None
            ):
                if agent.inventory.get("wood", 0) >= 5:
                    agent.inventory["wood"] -= 5
                else:
                    self.world.storehouse_wood -= 8

                agent.skills.gain_xp("building", 1.8)
                building_id = f"bld-house-{len(self.world.buildings) + 1}"
                building = Building(
                    id=building_id,
                    kind="house",
                    x=agent.x,
                    y=agent.y,
                    owner_id=agent.id,
                )
                self.world.buildings.append(building)
                tile.building_id = building_id
                tile.road = False
                if agent.home_id is None:
                    agent.home_id = building_id
                agent.remember(f"Built shelter {building_id} in Eden")
                self.world.add_event(
                    event_type="shelter_built",
                    description=f"{agent.name} constructed a new home at ({agent.x}, {agent.y}).",
                    agent_id=agent.id,
                    x=agent.x,
                    y=agent.y,
                )

        elif action == "cooperate":
            partner = next(
                (
                    other
                    for other in self.world.agents
                    if other.alive
                    and other.id != agent.id
                    and manhattan((agent.x, agent.y), (other.x, other.y)) <= 3
                ),
                None,
            )
            if partner is not None:
                if agent.inventory.get("food", 0) >= 2 and partner.hunger >= 45:
                    agent.inventory["food"] -= 1
                    partner.inventory["food"] = partner.inventory.get("food", 0) + 1
                    agent.adjust_relationship(partner.id, 0.22)
                    partner.adjust_relationship(agent.id, 0.28)
                    agent.remember(f"Shared rations with {partner.name}")
                    partner.remember(f"Received rations from {agent.name}")
                    self.world.add_event(
                        event_type="cooperation",
                        description=f"{agent.name} shared rations with {partner.name}.",
                        agent_id=agent.id,
                        x=agent.x,
                        y=agent.y,
                    )
                else:
                    # Socialize / conversational bonding during evening hours
                    agent.adjust_relationship(partner.id, 0.08)
                    partner.adjust_relationship(agent.id, 0.08)
                    agent.remember(f"Shared fireside conversation with {partner.name}")
                    partner.remember(f"Socialized with {agent.name}")

    def step(self) -> dict[str, Any]:
        """Advance the simulation by one deterministic tick."""
        self.world.tick += 1
        prev_phase = self.world.environment.phase
        weather_changed = self.world.environment.advance(self.random)

        if weather_changed:
            self.world.add_event(
                event_type="weather_changed",
                description=f"Weather shifted to {weather_changed}.",
            )
        if self.world.environment.phase != prev_phase and self.world.environment.phase in ("dawn", "night"):
            self.world.add_event(
                event_type="time_changed",
                description=(
                    f"Day {self.world.environment.day} dawned over Eden."
                    if self.world.environment.phase == "dawn"
                    else f"Nightfall settled over Eden (Day {self.world.environment.day})."
                ),
            )

        regenerate_resources(self.world)

        new_events_start = len(self.world.events)
        for agent in self.world.agents:
            agent.prev_x = agent.x
            agent.prev_y = agent.y
            if not agent.alive:
                continue

            self._update_needs(agent)
            if not agent.alive:
                continue

            decision = evaluate_agent_decision(self.world, agent, self.random)
            agent.current_action = decision.action
            agent.goal = decision.action
            agent.action_reason = decision.reason
            agent.target = decision.target
            self._execute_action(agent, decision.action, decision.target)

        sync_world_totals(self.world)
        self.world.rng_state = self.random.getstate()

        # Update and check all active missions against authoritative simulation state
        for mission in self.world.missions:
            mission.check_progression(self.world)

        tick_events = [e.to_dict() for e in self.world.events[new_events_start:]]
        return {
            "type": "world_update",
            "world_id": self.world.id,
            "tick": self.world.tick,
            "population": sum(1 for a in self.world.agents if a.alive),
            "food": self.world.food,
            "water": self.world.water,
            "wood": self.world.wood,
            "storehouse_food": self.world.storehouse_food,
            "storehouse_wood": self.world.storehouse_wood,
            "civilization_points": self.world.civilization_points,
            "environment": self.world.environment.to_dict(),
            "buildings": [b.to_dict() for b in self.world.buildings],
            "agents": [a.to_dict() for a in self.world.agents],
            "missions": [m.to_dict() for m in self.world.missions],
            "events": tick_events,
        }
