"""Tests for FastAPI endpoints, pause/step controls, actions, and JSON import/export."""

import httpx
import pytest

from app.main import app
from app.services.world_service import world_manager


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_world_lifecycle_and_pause_stops_ticks() -> None:
    world_manager.ensure_default_eden()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        res = await client.get("/worlds/eden-001")
        assert res.status_code == 200
        data = res.json()
        assert data["id"] == "eden-001"
        assert data["population"] == 20

        # Step once deterministically
        step_res = await client.post("/worlds/eden-001/step")
        assert step_res.status_code == 200
        tick_after_step = step_res.json()["tick"]
        assert tick_after_step >= 1

        # Pause guarantees ticks stay stopped
        pause_res = await client.post("/worlds/eden-001/pause")
        assert pause_res.status_code == 200
        assert pause_res.json()["running"] is False

        check_res = await client.get("/worlds/eden-001")
        assert check_res.json()["tick"] == tick_after_step


@pytest.mark.anyio
async def test_world_action_and_export_import_roundtrip() -> None:
    world_manager.ensure_default_eden()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        action_res = await client.post(
            "/worlds/eden-001/actions",
            json={"action_type": "trigger_weather", "weather": "rain"},
        )
        assert action_res.status_code == 200
        assert action_res.json()["environment"]["weather"] == "rain"

        export_res = await client.get("/worlds/eden-001/export")
        assert export_res.status_code == 200
        exported = export_res.json()
        assert exported["format"] == "synthetic-world/v0.1"

        exported["world"]["id"] = "eden-imported"
        exported["world"]["name"] = "Eden Copy"
        import_res = await client.post("/worlds/import", json={"world": exported})
        assert import_res.status_code == 200
        assert import_res.json()["id"] == "eden-imported"
        assert import_res.json()["environment"]["weather"] == "rain"


@pytest.mark.anyio
async def test_health_checkpoint_get_and_head() -> None:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        # GET /health
        res_get = await client.get("/health")
        assert res_get.status_code == 200
        data = res_get.json()
        assert data["status"] == "healthy"
        assert data["service"] == "synthetic-world-backend"
        assert "uptime_seconds" in data
        assert "timestamp" in data
        assert "active_worlds_count" in data

        # HEAD /health (used by uptime monitors & cron jobs)
        res_head = await client.head("/health")
        assert res_head.status_code == 200

        # GET /ping & HEAD /ping
        res_ping = await client.get("/ping")
        assert res_ping.status_code == 200
        assert res_ping.json() == {"ping": "pong"}

        res_ping_head = await client.head("/ping")
        assert res_ping_head.status_code == 200
