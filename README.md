# SYNTHETIC WORLD — Eden 0.1

An interactive browser-based artificial civilization simulator where visitors observe autonomous inhabitants, adjust world conditions, and save/restore deterministic civilizations.

## Architectural Principle

**The simulation engine works independently of any AI/LLM.**  
All terrain, resource economics, needs, pathfinding, and utility-based decisions run deterministically in Python (`backend/app/simulation/`) from a seeded PRNG. The React + Phaser 3 frontend renders the authoritative state received over REST and WebSockets.

## Repository Layout

- `frontend/` — React + TypeScript + Vite + Phaser 3 + Tailwind CSS isometric client
- `backend/` — FastAPI + WebSockets + deterministic Python simulation engine + pytest suite
- `docs/` — Architecture and simulation rule specifications

## Quick Start

### 1. Backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, press **RUN**, and watch **Eden** come alive.

### 3. Run Tests
```powershell
cd backend
.venv\Scripts\pytest
```

# mini_minecraft
