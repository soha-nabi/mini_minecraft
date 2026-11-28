"""Utility-based agent decision policy.

Implements U(a) = w1 * N(a) + w2 * R(a) + w3 * S(a) - w4 * C(a).
"""

from __future__ import annotations

from dataclasses import dataclass
from random import Random
from typing import TYPE_CHECKING

from .pathfinding import find_nearest_tile, is_adjacent_to_terrain, manhattan

if TYPE_CHECKING:
    from .agent import Agent
    from .world import World


@dataclass(frozen=True)
class ActionCandidate:
    action: str
    utility: float
    target: tuple[int, int] | None
    reason: str


ROLE_WEIGHTS: dict[str, dict[str, float]] = {
    "farmer": {"gather_food": 1.18, "gather_wood": 0.9, "explore": 0.85},
    "woodcutter": {"gather_wood": 1.22, "build_shelter": 1.1, "explore": 0.9},
    "builder": {"build_shelter": 1.3, "gather_wood": 1.1, "cooperate": 1.1},
    "scout": {"explore": 1.25, "gather_food": 1.0, "cooperate": 1.05},
    "forager": {"gather_food": 1.15, "cooperate": 1.12, "drink": 1.0},
}


def evaluate_agent_decision(
    world: World,
    agent: Agent,
    rng: Random,
) -> ActionCandidate:
    """Score all feasible actions for `agent` and pick the highest-utility option."""
    candidates: list[ActionCandidate] = []
    pos = (agent.x, agent.y)
    role_bias = ROLE_WEIGHTS.get(agent.role, {})
    traits = agent.traits
    skills = agent.skills

    # Determine circadian routine from day tick (24 ticks/day)
    tick_in_day = world.environment.tick_in_day
    if tick_in_day < 6:
        agent.schedule_routine = "night_rest"
    elif tick_in_day < 13:
        agent.schedule_routine = "morning_labor"
    elif tick_in_day < 18:
        agent.schedule_routine = "midday_trade"
    elif tick_in_day < 21:
        agent.schedule_routine = "evening_social"
    else:
        agent.schedule_routine = "night_rest"

    # Base weights for U(a) = w1*N + w2*R + w3*S - w4*C
    w1, w2, w3, w4 = 1.4, 0.9, 0.7, 0.25

    # 1. Drink (vital need)
    near_river = is_adjacent_to_terrain(
        world.tiles, agent.x, agent.y, world.width, world.height, "water"
    )
    well = next((b for b in world.buildings if b.kind == "well"), None)
    water_target: tuple[int, int] | None = None
    if near_river:
        water_target = pos
    elif well is not None and world.water > 0:
        water_target = (well.x, well.y)
    else:
        water_target = find_nearest_tile(
            world.tiles,
            world.width,
            world.height,
            pos,
            lambda t: is_adjacent_to_terrain(
                world.tiles, t.x, t.y, world.width, world.height, "water"
            ),
            max_radius=28,
        )

    if water_target is not None and (near_river or world.water > 0 or water_target != pos):
        dist = manhattan(pos, water_target)
        need = max(0.0, (agent.thirst - 25.0) / 75.0) * 100.0
        if agent.thirst >= 65:
            need += 35.0
        reward = 15.0
        social = 0.0
        cost = dist * 1.4 * (1.2 if traits.caution > 0.6 else 0.9)
        utility = w1 * need + w2 * reward + w3 * social - w4 * cost
        candidates.append(
            ActionCandidate(
                action="drink",
                utility=utility,
                target=water_target,
                reason=f"Thirst {agent.thirst:.0f}% — heading to water",
            )
        )

    # 2. Eat (vital need)
    has_carried_food = agent.inventory.get("food", 0) > 0
    storehouse = next((b for b in world.buildings if b.kind == "storehouse"), None)
    eat_target: tuple[int, int] | None = None
    if has_carried_food:
        eat_target = pos
    elif storehouse is not None and world.storehouse_food > 0:
        eat_target = (storehouse.x, storehouse.y)

    if eat_target is not None:
        dist = manhattan(pos, eat_target)
        need = max(0.0, (agent.hunger - 25.0) / 75.0) * 100.0
        if agent.hunger >= 65:
            need += 32.0
        reward = 18.0 if has_carried_food else 12.0
        cost = dist * 1.3
        utility = w1 * need + w2 * reward - w4 * cost
        candidates.append(
            ActionCandidate(
                action="eat",
                utility=utility,
                target=eat_target,
                reason=f"Hunger {agent.hunger:.0f}% — seeking food",
            )
        )

    # 3. Rest (circadian alignment + home preference)
    home = next((b for b in world.buildings if b.id == agent.home_id), None)
    rest_target = (home.x, home.y) if home is not None else pos
    dist_home = manhattan(pos, rest_target)
    energy_deficit = max(0.0, (100.0 - agent.energy))
    routine_rest_bonus = 28.0 if agent.schedule_routine == "night_rest" else 0.0
    need = (energy_deficit * 0.95) + routine_rest_bonus
    if agent.energy < 25:
        need += 35.0
    # Industrious agents resist resting prematurely during morning labor
    if agent.schedule_routine == "morning_labor" and agent.energy >= 35:
        need -= 15.0 * traits.industriousness
    reward = 18.0 if home is not None else 8.0
    cost = dist_home * 1.2
    candidates.append(
        ActionCandidate(
            action="rest",
            utility=w1 * need + w2 * reward - w4 * cost,
            target=rest_target,
            reason=(
                "Resting in shelter for the night"
                if agent.schedule_routine == "night_rest" and home is not None
                else f"Energy {agent.energy:.0f}% — resting stamina"
            ),
        )
    )

    # 4. Gather Food (farmers & foragers favored, scales with skill & industriousness)
    if agent.energy >= 20 and agent.schedule_routine in ("morning_labor", "midday_trade"):
        food_tile = find_nearest_tile(
            world.tiles,
            world.width,
            world.height,
            pos,
            lambda t: t.resource.get("food", 0.0) >= 1.5,
            max_radius=24,
        )
        if food_tile is not None:
            dist = manhattan(pos, food_tile)
            need = 20.0 if agent.inventory.get("food", 0) <= 2 else 6.0
            if world.storehouse_food < 50:
                need += 16.0
            skill_mult = 1.0 + (skills.farming if agent.role == "farmer" else skills.foraging) / 100.0
            reward = 28.0 * role_bias.get("gather_food", 1.0) * skill_mult * traits.industriousness
            social = 12.0 if world.storehouse_food < 60 else 4.0
            cost = dist * 1.4
            candidates.append(
                ActionCandidate(
                    action="gather_food",
                    utility=w1 * need + w2 * reward + w3 * social - w4 * cost,
                    target=food_tile,
                    reason=f"Farming & harvesting food (Proficiency {skills.farming:.0f}%)",
                )
            )

    # 5. Gather Wood (woodcutters favored, scales with woodcutting skill)
    if agent.energy >= 22 and agent.schedule_routine in ("morning_labor", "midday_trade"):
        wood_tile = find_nearest_tile(
            world.tiles,
            world.width,
            world.height,
            pos,
            lambda t: t.terrain == "forest" and t.resource.get("wood", 0.0) >= 1.5,
            max_radius=24,
        )
        if wood_tile is not None:
            dist = manhattan(pos, wood_tile)
            need = 20.0 if agent.home_id is None and agent.inventory.get("wood", 0) < 5 else 6.0
            skill_mult = 1.0 + skills.woodcutting / 100.0
            reward = 25.0 * role_bias.get("gather_wood", 1.0) * skill_mult * traits.industriousness
            social = 10.0 if world.storehouse_wood < 30 else 3.0
            cost = dist * 1.4
            candidates.append(
                ActionCandidate(
                    action="gather_wood",
                    utility=w1 * need + w2 * reward + w3 * social - w4 * cost,
                    target=wood_tile,
                    reason=f"Chopping timber in forest (Proficiency {skills.woodcutting:.0f}%)",
                )
            )

    # 6. Build Shelter / Granary (Builders or ambitious unhoused settlers)
    if (
        (agent.home_id is None or agent.role == "builder")
        and (agent.inventory.get("wood", 0) >= 5 or world.storehouse_wood >= 10)
        and agent.energy >= 28
        and agent.schedule_routine in ("morning_labor", "midday_trade")
    ):
        build_tile = find_nearest_tile(
            world.tiles,
            world.width,
            world.height,
            pos,
            lambda t: (
                t.terrain == "grassland"
                and t.building_id is None
                and not t.road
                and 10 <= t.x <= 23
                and 10 <= t.y <= 23
            ),
            max_radius=18,
        )
        if build_tile is not None:
            dist = manhattan(pos, build_tile)
            need = 48.0 if agent.home_id is None else 20.0
            skill_mult = 1.0 + skills.building / 100.0
            reward = 40.0 * role_bias.get("build_shelter", 1.0) * skill_mult * traits.ambition
            social = 20.0
            cost = dist * 1.2
            candidates.append(
                ActionCandidate(
                    action="build_shelter",
                    utility=w1 * need + w2 * reward + w3 * social - w4 * cost,
                    target=build_tile,
                    reason=f"Constructing new settlement shelter (Building {skills.building:.0f}%)",
                )
            )

    # 7. Cooperate / Socialize (Favored during evening_social or when neighbors are in need)
    needy = None
    best_dist = 999
    for other in world.agents:
        if not other.alive or other.id == agent.id:
            continue
        d = manhattan(pos, (other.x, other.y))
        rel = agent.relationships.get(str(other.id), 0.0)
        if d <= 5:
            # Need sharing: hungry neighbor without rations
            if other.hunger >= 50 and other.inventory.get("food", 0) == 0 and agent.inventory.get("food", 0) >= 2:
                if d < best_dist:
                    best_dist = d
                    needy = other
            # Evening social bonding around settlement center / well
            elif agent.schedule_routine == "evening_social" and d <= 3 and rel >= -0.2:
                if d < best_dist:
                    best_dist = d
                    needy = other

    if needy is not None:
        need = 12.0
        reward = 16.0 * (1.0 + agent.relationships.get(str(needy.id), 0.0))
        social = 48.0 * traits.sociability
        if agent.schedule_routine == "evening_social":
            social += 20.0
        cost = best_dist * 1.1
        candidates.append(
            ActionCandidate(
                action="cooperate",
                utility=w1 * need + w2 * reward + w3 * social - w4 * cost,
                target=(needy.x, needy.y),
                reason=(
                    f"Sharing provisions with {needy.name}"
                    if needy.hunger >= 50
                    else f"Socializing and bonding with {needy.name} (Trust {agent.relationships.get(str(needy.id), 0.0):+.2f})"
                ),
            )
        )

    # 8. Explore (baseline routine wander)
    explore_target = agent.target
    if (
        explore_target is None
        or explore_target == pos
        or not (0 <= explore_target[0] < world.width and 0 <= explore_target[1] < world.height)
        or not world.tiles[explore_target[1]][explore_target[0]].passable
    ):
        radius = 8 if traits.caution < 0.5 else 4
        for _ in range(10):
            tx = max(1, min(world.width - 2, agent.x + rng.randint(-radius, radius)))
            ty = max(1, min(world.height - 2, agent.y + rng.randint(-radius, radius)))
            if world.tiles[ty][tx].passable:
                explore_target = (tx, ty)
                break
    explore_utility = 16.0 * role_bias.get("explore", 1.0) + (10.0 * (1.0 - traits.caution)) + rng.uniform(0.0, 3.0)
    candidates.append(
        ActionCandidate(
            action="explore",
            utility=explore_utility,
            target=explore_target or pos,
            reason="Exploring the Eden perimeter",
        )
    )

    return max(candidates, key=lambda c: c.utility)
