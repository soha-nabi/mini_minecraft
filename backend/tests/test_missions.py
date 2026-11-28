"""Tests for mission system: objectives, progress tracking, rewards, and API endpoints."""

import httpx
import pytest

from app.main import app
from app.services.world_service import world_manager
from app.simulation import SimulationEngine, generate_eden_world


def test_starter_missions_initialized() -> None:
    world = generate_eden_world(seed=42)
    assert len(world.missions) == 5
    assert world.missions[0].id == "mission-01"
    assert world.missions[0].status == "active"
    assert world.civilization_points == 0


def test_mission_objective_updates_from_simulation_state() -> None:
    world = generate_eden_world(seed=42)
    engine = SimulationEngine(world)
    m1 = world.missions[0]

    # Verify initial objectives
    obj_food = next(o for o in m1.objectives if o.metric_key == "food_stored")
    assert obj_food.current_value >= 50.0
    assert obj_food.completed is True

    # Advance world ticks
    for _ in range(50):
        engine.step()

    # Day count objective should have progressed
    obj_days = next(o for o in m1.objectives if o.metric_key == "days_survived")
    assert obj_days.current_value > 0.0


def test_mission_completion_awards_points_and_badges() -> None:
    world = generate_eden_world(seed=42)
    engine = SimulationEngine(world)
    m1 = world.missions[0]

    # Force all objectives complete to test reward distribution
    for obj in m1.objectives:
        obj.completed = True

    assert m1.check_progression(world) is True
    assert m1.status == "completed"
    assert world.civilization_points == 100
    assert any(e.event_type == "mission_completed" for e in world.events)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_activate_mission_endpoint() -> None:
    world_manager.ensure_default_eden()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        res = await client.post("/worlds/eden-001/missions/mission-02/activate")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "success"
        assert data["mission"]["id"] == "mission-02"
        assert data["mission"]["status"] == "active"
