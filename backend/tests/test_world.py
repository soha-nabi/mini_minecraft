"""Tests for Eden world generation and JSON serialization."""

from app.simulation import World, generate_eden_world


def test_eden_grid_and_features() -> None:
    world = generate_eden_world(seed=42)
    assert world.width == 32
    assert world.height == 32
    assert len(world.tiles) == 32
    assert all(len(row) == 32 for row in world.tiles)

    terrains = {tile.terrain for row in world.tiles for tile in row}
    assert {"grassland", "water", "forest", "mountain", "sand", "farmland"}.issubset(terrains)
    assert len(world.agents) == 20
    assert len(world.buildings) >= 7
    assert all(world.tiles[a.y][a.x].passable for a in world.agents)


def test_world_json_roundtrip() -> None:
    world = generate_eden_world(seed=99)
    raw = world.to_dict()
    restored = World.from_dict(raw)

    assert restored.id == world.id
    assert restored.seed == world.seed
    assert restored.width == world.width
    assert restored.height == world.height
    assert len(restored.agents) == len(world.agents)
    assert len(restored.buildings) == len(world.buildings)
    assert restored.food == world.food
    assert restored.water == world.water
