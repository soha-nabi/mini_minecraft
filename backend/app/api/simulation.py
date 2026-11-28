"""Simulation playback control endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.world_schemas import ResetWorldRequest, SpeedRequest
from app.services.world_service import world_manager

router = APIRouter(prefix="/worlds", tags=["simulation"])


@router.post("/{world_id}/start")
async def start_simulation(world_id: str) -> dict[str, object]:
    rt = await world_manager.start(world_id)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")
    return {"world_id": world_id, "running": rt.running, "speed": rt.speed}


@router.post("/{world_id}/pause")
async def pause_simulation(world_id: str) -> dict[str, object]:
    rt = await world_manager.pause(world_id)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")
    return {"world_id": world_id, "running": rt.running, "speed": rt.speed}


@router.post("/{world_id}/step")
async def step_simulation(world_id: str) -> dict[str, object]:
    result = await world_manager.step_once(world_id)
    if result is None:
        raise HTTPException(status_code=404, detail="World not found")
    return result


@router.post("/{world_id}/speed")
async def set_simulation_speed(world_id: str, req: SpeedRequest) -> dict[str, object]:
    rt = await world_manager.set_speed(world_id, req.speed)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")
    return {"world_id": world_id, "running": rt.running, "speed": rt.speed}


@router.post("/{world_id}/reset")
async def reset_world(world_id: str, req: ResetWorldRequest | None = None) -> dict[str, object]:
    seed = req.seed if req is not None else None
    rt = await world_manager.reset_world(world_id, seed=seed)
    if rt is None:
        raise HTTPException(status_code=404, detail="World not found")
    return world_manager.serialize_full_state(rt)
