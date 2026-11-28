"""Tests for agent pathfinding, terrain constraints, and utility decisions."""

from random import Random

from app.simulation import SimulationEngine, generate_eden_world
from app.simulation.decisions import evaluate_agent_decision
from app.simulation.pathfinding import find_path


def test_agents_never_step_on_impassable_terrain() -> None:
    world = generate_eden_world(seed=42)
    engine = SimulationEngine(world)

    for _ in range(45):
        engine.step()
        for agent in world.agents:
            if agent.alive:
                tile = world.tile_at(agent.x, agent.y)
                assert tile is not None
                assert tile.passable, f"{agent.name} stepped onto {tile.terrain} at ({agent.x}, {agent.y})"


def test_astar_avoids_water_and_mountains() -> None:
    world = generate_eden_world(seed=42)
    start = (17, 15)
    # Find a passable tile across the river on the western bank
    west_target = next(
        (t.x, t.y)
        for row in world.tiles
        for t in row
        if t.x <= 6 and t.passable
    )
    path = find_path(world.tiles, world.width, world.height, start, west_target, max_expansions=1024)
    if path:
        for px, py in path:
            assert world.tiles[py][px].passable


def test_utility_policy_prioritizes_urgent_thirst_and_hunger() -> None:
    world = generate_eden_world(seed=42)
    rng = Random(42)
    agent = world.agents[0]

    agent.thirst = 90.0
    agent.hunger = 10.0
    agent.energy = 80.0
    assert evaluate_agent_decision(world, agent, rng).action == "drink"

    agent.thirst = 5.0
    agent.hunger = 90.0
    assert evaluate_agent_decision(world, agent, rng).action == "eat"

    agent.hunger = 10.0
    agent.energy = 8.0
    assert evaluate_agent_decision(world, agent, rng).action == "rest"
