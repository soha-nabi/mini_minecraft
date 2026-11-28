# WORLD
### Not just a world to explore. A world that's yours to create.

<p align="center">
  <strong>BUILD. EXPLORE. CRAFT. SURVIVE. REPEAT.</strong>
</p>

<p align="center">
  A personal 3D voxel survival sandbox inspired by the freedom of Minecraft, with procedural worlds, survival mechanics, crafting, building and AI-powered inhabitants.
</p>

---

## 🎮 WHAT IF YOU COULD BUILD YOUR OWN WORLD?

It started with a completely different idea.

I was supposed to be working on a technical RAG-based AI project. Then came the GTA 6 hype, a random thought, and one question:

**"Why not build a game myself?"**

Well... that little distraction turned into SYNTHETIC WORLD.

What started as an experiment became a playable 3D survival sandbox where I can explore, mine, craft, build, farm and create my own little universe.

And honestly? I'm a little too obsessed with it now.

---

## ✨ THE WORLD IS YOURS

Synthetic World is designed around one simple idea:

**You shouldn't just watch a world evolve. You should be able to live in it.**

### 🗺️ Explore a Procedural Voxel Island

- Discover procedurally generated terrain.
- Explore forests, hills, beaches and underground areas.
- Discover natural resources and hidden materials.
- Experience an atmospheric day-and-night cycle.
- Navigate a fully 3D environment.

### ⛏️ Mine. Collect. Create.

- Break blocks and collect resources.
- Mine stone and underground ores.
- Harvest wood, leaves and other materials.
- Collect floating resource drops.
- Build your own inventory of materials.

### 🏡 Build Your Own Universe

- Place and remove blocks.
- Construct walls, roofs, doors and shelters.
- Rotate structures before placement.
- Preview building positions before placing them.
- Create farms, homes and custom structures.
- Use torches to illuminate your surroundings.

### ⚒️ Crafting & Progression

- Craft wooden and stone tools.
- Create crafting tables and furnaces.
- Upgrade your equipment.
- Manage tool durability.
- Turn harvested crops into food.

### 🌱 Farming & Survival

- Till soil and plant seeds.
- Watch crops grow through multiple stages.
- Harvest wheat and collect seeds.
- Manage hunger, health and hydration.
- Find food and water.
- Survive the changing environment.

### 🌙 Survive the Night

- Experience changing environmental conditions.
- Encounter hostile creatures after dark.
- Defend yourself with weapons.
- Build shelters for protection.
- Fight, survive and respawn when things go wrong.

### 🤖 Meet the Inhabitants

The island isn't meant to be empty.

Meet characters such as Alden, Elara and Finn.

- Interact with inhabitants.
- Exchange gifts.
- Develop trust and relationships.
- Explore the possibilities of AI-powered characters.

### 🎯 Missions & Challenges

Your world comes with objectives that encourage exploration and progression.

- Gather resources.
- Craft equipment.
- Mine materials.
- Construct shelters.
- Farm crops.
- Survive the night.

Complete objectives and earn civilization points.

---

## 🕹️ CONTROLS

| Action | Control |
|---|---|
| Move | `W A S D` |
| Sprint | `SHIFT` |
| Jump | `SPACE` |
| Look Around | Mouse |
| Mine / Attack | Left Click |
| Place / Build | Right Click |
| Rotate Structure | `R` |
| Interact / Drink | `E` |
| Eat Food | `F` |
| Crafting | `C` |
| Inventory | `I` |
| Missions | `M` |
| Hotbar | `1–9` |
| Unlock Mouse | `ESC` |

---

## 🧰 TECH STACK

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Application and game logic |
| Three.js | 3D rendering |
| Vite | Development and build tooling |
| IndexedDB | Persistent local world storage |

The project uses a modular architecture to keep rendering, world generation, simulation, game state and interface components organized independently.

---

## 🏗️ PROJECT STRUCTURE

```text
synthetic-world/
│
├── frontend/
│   └── src/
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

*Note: Adjust this structure to match the current repository layout.*

---

## 🚀 GETTING STARTED

### Prerequisites

- Node.js
- npm
- A modern browser with WebGL support

### Installation

```bash
# Clone the repository
git clone YOUR_REPOSITORY_URL

# Navigate into the project
cd synthetic-world

# Navigate into frontend
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Open the local development URL displayed by Vite.

### Production Build

```bash
npm run build
```

---

## 💾 YOUR WORLDS. YOUR RULES.

Synthetic World supports multiple named worlds and local persistence.

The current save system is designed to preserve:

- Player position and orientation.
- Inventory and equipment durability.
- Modified blocks and constructed structures.
- Survival statistics.
- Mission progress.
- Day-and-night progression.

Create different worlds, experiment with different builds and return to your own creations.

---

## 🛣️ THE ROAD AHEAD

This is an evolving project. There's a lot more I want to explore.

| Version | Planned direction |
|---|---|
| 0.1 | Initial 3D survival sandbox |
| 0.2 | Building, crafting, farming and persistence |
| 0.3 | Wildlife and intelligent inhabitants |
| 0.4 | Evolving civilizations and ecosystems |
| 0.5 | Expanded exploration and world events |
| 0.6 | Multiplayer and shared worlds |
| 1.0 | A richer, connected synthetic universe |

Future features are planned, not all implemented yet.

---

## 🧪 THE EXPERIMENT BEHIND THE GAME

Beyond making a game, Synthetic World is my way of exploring:

- Procedural world generation.
- Real-time 3D rendering.
- Game physics and collision systems.
- Simulation and autonomous behaviour.
- Persistent game-state management.
- AI-powered character interactions.

I'm especially interested in exploring how artificial inhabitants could make independent decisions, develop relationships and contribute to a world that continues evolving.

---

## 💜 A LITTLE NOTE

This project wasn't on my original to-do list.

I wanted to build a RAG project. I got distracted. I started experimenting with 3D development, learned things I hadn't planned to learn, and somehow ended up building my own little Minecraft-inspired world.

And the first person who got genuinely excited about playing it?

My brother.

That made the whole thing even more fun.

**Sometimes the best things you build are the things you never planned to build.**

---

<p align="center">
  <h3>WELCOME TO SYNTHETIC WORLD.</h3>
  <strong>Your world. Your imagination. Your rules.</strong>
</p>

<p align="center">
  Built with curiosity, code, and a slightly unhealthy amount of enthusiasm. 
</p>

---

⭐ If you find this project interesting, consider starring the repository and following its development!</p>
