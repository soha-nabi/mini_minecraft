"""FastAPI application entry point for Synthetic World."""

from __future__ import annotations

import os
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse

from app.api import simulation, websocket, worlds
from app.services.world_service import world_manager

START_TIME = time.time()
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")
CORS_ORIGINS_RAW = os.getenv("CORS_ORIGINS", "*")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
if CORS_ORIGINS_RAW and CORS_ORIGINS_RAW != "*":
    for origin in CORS_ORIGINS_RAW.split(","):
        trimmed = origin.strip()
        if trimmed and trimmed not in allowed_origins:
            allowed_origins.append(trimmed)


@asynccontextmanager
async def lifespan(_: FastAPI):
    world_manager.ensure_default_eden()
    try:
        yield
    finally:
        await world_manager.shutdown()


app = FastAPI(
    title="Synthetic World API",
    version="0.1.0",
    description="Deterministic artificial civilization simulator backend (Eden 0.1).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if CORS_ORIGINS_RAW == "*" else allowed_origins,
    allow_origin_regex=r"https?://.*" if CORS_ORIGINS_RAW == "*" else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(worlds.router)
app.include_router(simulation.router)
app.include_router(websocket.router)


@app.get("/", response_class=HTMLResponse)
async def root() -> str:
    return """<!DOCTYPE html>
<html>
<head>
    <title>Synthetic World API</title>
    <style>
        body { font-family: system-ui, sans-serif; background: #0e1621; color: #f8fafc; padding: 2rem; max-width: 600px; margin: auto; }
        a { color: #38bdf8; }
        .card { background: #1e293b; padding: 1.5rem; border-radius: 0.75rem; border: 1px solid #334155; }
        .btn { display: inline-block; background: #10b981; color: #022c22; font-weight: bold; padding: 0.5rem 1rem; border-radius: 0.5rem; text-decoration: none; margin-top: 1rem; }
    </style>
</head>
<body>
    <div class="card">
        <h1>SYNTHETIC WORLD Backend</h1>
        <p>The backend simulation server is active and running.</p>
        <p>Interactive web client: <a href="http://localhost:5173">http://localhost:5173</a></p>
        <p>Interactive API docs: <a href="/docs">/docs</a></p>
        <a href="http://localhost:5173" class="btn">Open Frontend</a>
    </div>
</body>
</html>"""


@app.get("/favicon.ico")
async def favicon() -> RedirectResponse:
    # Redirect to avoid 404 logs when opened directly in browser
    return RedirectResponse(url="/docs")


@app.api_route("/health", methods=["GET", "HEAD"])
async def health() -> dict[str, object]:
    """Health checkpoint endpoint for cron jobs (e.g. UptimeRobot, cron-job.org, Render) to keep server warm."""
    uptime = time.time() - START_TIME
    try:
        active_worlds = world_manager.list_worlds()
        worlds_count = len(active_worlds)
    except Exception:
        worlds_count = 0

    return {
        "status": "healthy",
        "service": "synthetic-world-backend",
        "version": "0.1.0",
        "uptime_seconds": round(uptime, 2),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "active_worlds_count": worlds_count,
    }


@app.api_route("/ping", methods=["GET", "HEAD"])
async def ping() -> dict[str, str]:
    """Lightweight ping endpoint returning pong."""
    return {"ping": "pong"}
