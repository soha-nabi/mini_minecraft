"""Tests for determinism, resource dynamics, and save/restore continuation."""

from app.simulation import SimulationEngine, World, generate_eden_world


def test_deterministic_replay_same_seed() -> None:
    world_a = generate_eden_world(seed=1337)
    world_b = generate_eden_world(seed=1337)
    engine_a = SimulationEngine(world_a)
    engine_b = SimulationEngine(world_b)

    for _ in range(30):
        res_a = engine_a.step()
        res_b = engine_b.step()
        assert res_a["tick"] == res_b["tick"]
        assert res_a["food"] == res_b["food"]
        assert res_a["water"] == res_b["water"]
        assert res_a["population"] == res_b["population"]
        assert [(a["x"], a["y"], a["current_action"]) for a in res_a["agents"]] == [
            (b["x"], b["y"], b["current_action"]) for b in res_b["agents"]
        ]


def test_save_restore_continues_identically() -> None:
    world_a = generate_eden_world(seed=77)
    engine_a = SimulationEngine(world_a)
    for _ in range(15):
        engine_a.step()

    snapshot = world_a.to_dict()
    world_b = World.from_dict(snapshot)
    engine_b = SimulationEngine(world_b)

    for _ in range(15):
        res_a = engine_a.step()
        res_b = engine_b.step()
        assert res_a["food"] == res_b["food"]
        assert res_a["water"] == res_b["water"]
        assert [(a["x"], a["y"], a["hunger"], a["thirst"]) for a in res_a["agents"]] == [
            (b["x"], b["y"], b["hunger"], b["thirst"]) for b in res_b["agents"]
        ]


def test_resources_change_over_simulation() -> None:
    world = generate_eden_world(seed=42)
    engine = SimulationEngine(world)
    initial_food = world.food
    initial_water = world.water

    food_samples = {initial_food}
    water_samples = {initial_water}
    for _ in range(25):
        engine.step()
        food_samples.add(world.food)
        water_samples.add(world.water)

    assert len(food_samples) > 1
    assert len(water_samples) > 1
    assert world.environment.tick_in_day != 6 or world.environment.day > 1
