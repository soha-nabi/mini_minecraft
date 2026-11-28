# SYNTHETIC WORLD

<p align="center">
  <strong>A PROCEDURAL 3D VOXEL SURVIVAL SANDBOX</strong>
</p>

<p align="center">
  <em>Build your world. Shape your environment. Survive your creation.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/ENGINE-Three.js-black?style=for-the-badge&logo=threedotjs" alt="Three.js" />
  <img src="https://img.shields.io/badge/FRAMEWORK-React-20232A?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/LANGUAGE-TypeScript-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/BUILD-Vite-646CFF?style=for-the-badge&logo=vite" alt="Vite" />
  <img src="https://img.shields.io/badge/STORAGE-IndexedDB-orange?style=for-the-badge" alt="IndexedDB" />
</p>

<p align="center">
  <strong>EXPLORE · HARVEST · CRAFT · BUILD · SURVIVE</strong>
</p>

---

## OVERVIEW

**Synthetic World** is an interactive, first-person 3D voxel survival sandbox built around procedural terrain generation, real-time environmental simulation, resource management, crafting, construction and persistent world states.

Inspired by the creative freedom of sandbox games, the project explores how a procedurally generated environment can become a fully interactive world rather than a static simulation.

Players can explore generated landscapes, mine resources, construct structures, cultivate crops, manage survival attributes, encounter hostile entities and interact with inhabitants.

The objective is simple:

**Create a world that players don't just explore, but actively shape and inhabit.**

---

## GAMEPLAY

### Core Gameplay Loop

```text
       PROCEDURAL WORLD
              |
              v
          EXPLORATION
              |
              v
       RESOURCE COLLECTION
              |
              v
       CRAFTING & PROGRESSION
              |
              v
       CONSTRUCTION & FARMING
              |
              v
       SURVIVAL & INTERACTION
              |
              v
        WORLD DEVELOPMENT
              |
              +------> CONTINUE EXPLORING
```

### 01. Procedural World Generation

Worlds are generated through a procedural voxel terrain system designed to create explorable environments.

- Procedurally generated islands and terrain.
- Height variations, rolling hills and natural elevation.
- Grass, dirt, stone and sandy terrain layers.
- Oak and pine tree generation.
- Log and foliage placement.
- Surrounding water and coastal environments.
- Resource distribution across the terrain.
- Dynamic day-and-night progression.

### 02. Real-Time 3D Interaction

The environment is designed for direct player interaction through a first-person control system.

- WASD-based movement.
- Mouse-driven camera orientation.
- Jumping, sprinting and gravity.
- Voxel collision handling.
- Block targeting and interaction.
- Mining and resource collection.
- Block placement and world modification.
- Real-time environmental feedback.

### 03. Resource & Inventory Management

The resource system connects exploration, mining, crafting and progression.

- Mine terrain and collect materials.
- Harvest wood, stone and ores.
- Collect floating resource drops.
- Manage inventory slots and equipment.
- Track tool durability.
- Unlock more advanced crafting possibilities.
- Use resources to construct and expand settlements.

### 04. Construction System

A modular building system allows players to modify the environment and construct custom structures.

- Place and remove voxel blocks.
- Construct walls, floors, roofs and shelters.
- Place doors, glass and wooden structures.
- Rotate structures before placement.
- Preview placement validity through a visual ghost system.
- Use torches for illumination.
- Persist constructed structures across saved sessions.

### 05. Crafting & Progression

Crafting introduces a progression layer that connects collected materials with new capabilities.

- Craft wooden and stone tools.
- Create crafting tables and furnaces.
- Craft axes, pickaxes, hoes and weapons.
- Manage equipment durability.
- Process resources into usable materials.
- Unlock survival and construction capabilities.

### 06. Farming & Survival Simulation

Survival mechanics introduce resource dependencies and environmental challenges.

- Till soil and prepare farmland.
- Plant seeds and track crop growth stages.
- Harvest wheat and collect seeds.
- Prepare food through crafting.
- Manage health, hunger and hydration.
- Consume food and water to maintain survival.
- Experience starvation and dehydration effects.

### 07. Environmental Threats & Combat

The environment introduces hostile entities and survival challenges.

- Day-and-night environmental transitions.
- Hostile creature spawning during nighttime.
- Combat through equipped weapons.
- Resource drops from defeated creatures.
- Shelter detection and protection mechanics.
- Respawn and player recovery systems.

### 08. Interactive Inhabitants

Synthetic World also explores the concept of populated environments.

Meet inhabitants such as **Alden, Elara and Finn**.

Current interaction capabilities include:

- Character interaction.
- Gift exchange.
- Trust and relationship progression.
- Character movement and wandering.

The broader direction is to evolve these inhabitants into more autonomous entities with individual goals, memory, relationships and decision-making capabilities.

### 09. Missions & Objectives

An objective system provides structured progression alongside open-ended gameplay.

Players can complete activities involving:

- Resource collection.
- Tool crafting.
- Mining and exploration.
- Shelter construction.
- Farming and harvesting.
- Nighttime survival.

Mission progress contributes to the world's progression system.

---

## TECHNICAL ARCHITECTURE

Synthetic World follows a modular architecture that separates rendering, world generation, gameplay simulation, state management and persistence.

### System Architecture

```text
                  SYNTHETIC WORLD
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
     PRESENTATION    GAME SYSTEMS    PERSISTENCE
          |              |              |
          v              v              v
      React UI       World Engine    IndexedDB
          |              |              |
          v              v              v
      Sandbox HUD   World Generator   Save / Load
          |              |              |
          v              v              v
     Player Input    Voxel Terrain    World State
          |              |              |
          +--------------+--------------+
                         |
                         v
                 THREE.JS RENDERER
                         |
                         v
                 INTERACTIVE WORLD
```

### Core Engineering Components

| Component | Responsibility |
|---|---|
| WorldGenerator3D | Procedural terrain and environment generation |
| GameEngine3D | Core gameplay simulation and interactions |
| SandboxCanvas | Three.js rendering and player environment |
| SandboxHUD | Gameplay interface and player feedback |
| useSandboxStore | Shared gameplay state management |
| storage | Local world persistence |
| sandbox | Shared game definitions and data structures |

### Engineering Focus

The project brings together several core areas of software and game engineering:

- Procedural generation and spatial world representation.
- Real-time rendering through Three.js.
- First-person movement and collision systems.
- Interactive voxel manipulation.
- Game-state and inventory management.
- Environmental and survival simulation.
- Persistent storage and world restoration.
- Modular frontend architecture.

---

## TECHNOLOGY STACK

| Technology | Role |
|---|---|
| React | Component-driven user interface |
| TypeScript | Type-safe application and game logic |
| Three.js | Real-time 3D rendering |
| Vite | Development server and production bundling |
| IndexedDB | Persistent local world storage |
| JavaScript | Runtime application logic |
| CSS | Interface styling and visual presentation |

### Why This Stack?

**React + TypeScript**

Provides a structured interface layer and type-safe development environment for managing game UI, player interactions and shared application state.

**Three.js**

Powers the 3D environment, rendering pipeline, camera, lighting and visual representation of the voxel world.

**Vite**

Provides a fast development workflow and optimized production build pipeline.

**IndexedDB**

Enables local persistence of named worlds and their associated gameplay data without requiring a remote database for the current single-player implementation.

---

## WORLD PERSISTENCE

World persistence is a central part of the experience.

Synthetic World supports multiple named worlds, allowing players to create, save, reload and manage separate environments.

The save system is designed to preserve:

| Data | Persistence |
|---|---|
| Player position and orientation | Supported |
| Inventory and equipment durability | Supported |
| Modified terrain and structures | Supported |
| Player survival statistics | Supported |
| Mission progress | Supported |
| Day-and-night progression | Supported |

The objective is to ensure that a world remains continuous between gameplay sessions.

---

## PROJECT STRUCTURE

```text
synthetic-world/
│
├── frontend/
│   │
│   └── src/
│       │
│       ├── components/
│       │   └── sandbox/
│       │       ├── SandboxCanvas.tsx
│       │       └── SandboxHUD.tsx
│       │
│       ├── systems/
│       │   ├── WorldGenerator3D.ts
│       │   └── GameEngine3D.ts
│       │
│       ├── store/
│       │   └── useSandboxStore.ts
│       │
│       ├── storage.ts
│       ├── sandbox.ts
│       └── App.tsx
│
└── README.md
```

*This is the documented project structure; update it if the repository's current implementation differs.*

---

## GETTING STARTED

### Prerequisites

- Node.js
- npm
- Modern browser with WebGL support
- Git

### Installation

```bash
# Clone the repository
git clone YOUR_REPOSITORY_URL

# Navigate to the project
cd synthetic-world

# Navigate to the frontend
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open the local URL provided by Vite.

### Production Build

```bash
npm run build
```

---

## CONTROLS

| Action | Input |
|---|---|
| Move | W / A / S / D |
| Sprint | Shift |
| Jump | Space |
| Look Around | Mouse |
| Mine / Attack | Left Click |
| Place / Build | Right Click |
| Rotate Structure | R |
| Interact / Drink | E |
| Eat Food | F |
| Crafting | C |
| Inventory | I |
| Missions | M |
| Hotbar Selection | 1–9 |
| Unlock Cursor | Esc |

---

## DEVELOPMENT ROADMAP

Synthetic World is an evolving project. The roadmap focuses on expanding the simulation beyond conventional survival mechanics.

| Version | Development Direction |
|---|---|
| 0.1 | Initial 3D voxel survival environment |
| 0.2 | Building, crafting, farming and persistence |
| 0.3 | Expanded wildlife and intelligent inhabitants |
| 0.4 | Autonomous civilizations and evolving ecosystems |
| 0.5 | Expanded exploration and dynamic world events |
| 0.6 | Multiplayer and shared environments |
| 1.0 | A richer, connected synthetic universe |

*Roadmap items represent planned development, not necessarily implemented functionality.*

### Future Research & Development

Areas of exploration include:

**Autonomous Inhabitants**
- Independent character goals.
- Memory and relationship systems.
- Dynamic dialogue and contextual interactions.
- Autonomous resource gathering.
- Character schedules and routines.

**Living Environments**
- Wildlife ecosystems.
- Resource cycles.
- Dynamic environmental events.
- Player-independent world activity.
- Settlements that develop over time.

**Expanded Gameplay**
- New biomes and terrain types.
- More advanced resource progression.
- Additional survival mechanics.
- Larger exploration environments.
- Multiplayer world synchronization.

---

## ENGINEERING VALIDATION

The development process includes testing of core gameplay systems and persistence behavior.

The reported automated engine and storage test checklist covers:

- World save and reload behavior.
- Player movement and collision handling.
- Mining and inventory collection.
- Crafting and durability updates.
- Persistence of modified blocks.
- Farming growth and harvesting.
- Nighttime creature spawning and combat.
- Death and respawn behavior.
- Isolation between multiple saved worlds.

These checks are intended to validate the underlying game systems. Browser-level performance, compatibility and end-to-end gameplay testing remain separate validation concerns.

---

## THE IDEA BEHIND SYNTHETIC WORLD

This project started with a completely different intention.

I was supposed to be building a technical RAG-based AI project. Then came the GTA 6 hype, a random thought, and an unexpected decision:

**Why not build a game myself?**

That thought turned into an experiment with Three.js, procedural generation, physics, rendering, game mechanics and world persistence.

What started as curiosity became a playable environment where I could explore, mine, build, farm and create my own little universe.

It also became an opportunity to experiment with systems I hadn't originally planned to work on.

And the first person who genuinely got excited about playing it was my brother.

That made the project even more special.

The RAG project is still waiting.

---

<p align="center">
  <strong>WELCOME TO SYNTHETIC WORLD</strong>
</p>

<p align="center">
  <em>Your world. Your imagination. Your rules.</em>
</p>

<p align="center">
  Built through experimentation, engineering and a curiosity for creating interactive worlds.
</p>

---

<p align="center">
  If you find the project interesting, consider starring the repository and following its development.
</p>

<p align="center">
  <strong>THE WORLD IS STILL EVOLVING.</strong>
</p>
