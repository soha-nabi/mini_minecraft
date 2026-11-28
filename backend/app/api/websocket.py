"""WebSocket endpoint for live simulation updates."""

from __future__ import annotations

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.world_service import world_manager

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/worlds/{world_id}")
async def world_websocket(websocket: WebSocket, world_id: str) -> None:
    rt = world_manager.get_runtime(world_id)
    if rt is None:
        await websocket.close(code=4404)
        return

    await websocket.accept()
    rt.subscribers.add(websocket)
    try:
        await websocket.send_json(world_manager.serialize_full_state(rt))
        while True:
            msg = await websocket.receive_json()
            cmd = msg.get("command")
            if cmd == "start":
                await world_manager.start(world_id)
            elif cmd == "pause":
                await world_manager.pause(world_id)
            elif cmd == "step":
                await world_manager.step_once(world_id)
            elif cmd == "speed" and isinstance(msg.get("speed"), (int, float)):
                speed = max(0.25, min(8.0, float(msg["speed"])))
                await world_manager.set_speed(world_id, speed)
    except WebSocketDisconnect:
        pass
    finally:
        rt.subscribers.discard(websocket)
