"""REST API routes for world management, actions, and JSON save/load."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.world_schemas import (
    CreateWorldRequest,
    ImportWorldRequest,
    WorldActionRequest,
)
from app.services.world_service import world_manager

router = APIRouter(prefix="/worlds", tags=["worlds"])


@router.get("")
async def list_worlds() -> dict[str, object]:
    return {"worlds": world_manager.list_worlds()}


@router.post("")
async def create_world(req: CreateWorldRequest) -> dict[str, object]:
    rt = world_manager.create_world(
        name=req.name,
        seed=req.seed,
        width=req.width,
        height=req.height,
    )
    return world_manager.serialize_full_state(rt)


@router.post("/import")
async def import_world(req: ImportWorldRequest) -> dict[str, object]:
    try:
        rt = await world_manager.import_world(req.world)
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=f"Invalid world snapshot: {exc}") from exc
    return world_manager.serialize_full_state(rt)


@router.get("/{world_id}")
async def get_world(world_id: str) -> dict[str, object]:
    rt = world_manager.get_runtime(world_id)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")
    return world_manager.serialize_full_state(rt)


@router.get("/{world_id}/events")
async def get_world_events(world_id: str) -> dict[str, object]:
    rt = world_manager.get_runtime(world_id)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")
    return {"world_id": world_id, "events": [e.to_dict() for e in rt.world.events]}


@router.get("/{world_id}/export")
async def export_world(world_id: str) -> dict[str, object]:
    data = world_manager.export_world(world_id)
    if data is None:
        raise HTTPException(status_code=404, detail="World not found")
    return data


@router.post("/{world_id}/actions")
async def apply_world_action(world_id: str, req: WorldActionRequest) -> dict[str, object]:
    result = await world_manager.apply_action(world_id, req)
    if result is None:
        raise HTTPException(status_code=404, detail="World not found")
    return result


@router.post("/{world_id}/missions/{mission_id}/activate")
async def activate_mission(world_id: str, mission_id: str) -> dict[str, object]:
    rt = world_manager.get_runtime(world_id)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")

    target_mission = next((m for m in rt.world.missions if m.id == mission_id), None)
    if target_mission is None:
        raise HTTPException(status_code=404, detail="Mission not found")

    target_mission.status = "active"
    target_mission.start_tick = rt.world.tick
    rt.world.add_event(
        event_type="mission_accepted",
        description=f"Mission accepted: '{target_mission.title}' (Reward: {target_mission.reward_points} pts).",
        payload={"mission_id": target_mission.id},
    )

    update = {
        "type": "world_action",
        "world_id": rt.world.id,
        "tick": rt.world.tick,
        "missions": [m.to_dict() for m in rt.world.missions],
        "events": [e.to_dict() for e in rt.world.events[-1:]],
    }
    await world_manager.broadcast(world_id, update)
    return {"status": "success", "mission": target_mission.to_dict()}
