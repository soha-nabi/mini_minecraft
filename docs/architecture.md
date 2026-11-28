# Synthetic World — Architecture (v0.1 · Eden)

## Core Separation of Concerns

1. **Simulation Engine (`backend/app/simulation/`)**
   - Owns all authoritative state (`WorldState`, `Tile`, `Building`, `Agent`, `EnvironmentState`).
   - Uses a dedicated `random.Random(seed)` instance per world for deterministic reproducibility.
   - Executes fixed-tick steps independent of any LLM or UI loop.

2. **Backend API & Live Transport (`backend/app/api/`, `backend/app/services/`)**
   - FastAPI serves REST endpoints for world creation, inspection, actions, and JSON save/load.
   - `SimulationManager` drives background async tick loops (`1x`, `2x`, `4x`, `0.5x`) and broadcasts state deltas/snapshots over `/ws/worlds/{id}`.

3. **Frontend Renderer & HUD (`frontend/src/`)**
   - `BootScene` loads the clean illustrated isometric SVG asset pack.
   - `WorldScene` projects `(x, y)` coordinates to 64×32 diamond isometric screen coordinates, depth-sorts tiles, buildings, and agents by `(x + y)`, and smoothly interpolates inhabitant movement across ticks.
   - React + Zustand manage simulation controls, tile/agent inspection, event logs, and JSON export/import.
