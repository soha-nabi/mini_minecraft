# SYNTHETIC WORLD — Post-Eden 0.1 Master Roadmap

SYNTHETIC WORLD is engineered on a strict architectural principle: **The simulation engine is authoritative, deterministic, and fully functional without an LLM.** AI acts as a high-level cognitive, strategic, and natural-language intervention layer that translates user intent into validated simulation actions.

---

## 1. Release Milestone Map

```mermaid
flowchart LR
    A["Eden 0.1\nFoundation\n(Complete)"] --> B["Eden 0.2\nAutonomous\nInhabitants"]
    B --> C["Eden 0.3\nEconomy &\nEnvironment"]
    C --> D["Eden 0.4\nAI World\nController"]
    D --> E["Eden 0.5\nGallery &\nForking"]
    E --> F["Eden 1.0\nSocial Platform\n& Research"]
```

| Version | Focus | Core Deliverables | Verification Metric |
| :--- | :--- | :--- | :--- |
| **Eden 0.1** | Foundation *(Complete)* | 32×32 grid, diamond isometric renderer, 20 settlers, utility policy, deterministic save/restore. | Zero pathfinding leaks, identical replay from seed. |
| **Eden 0.2** | Living Inhabitants | Trait profiles (Big-5 & work ethics), routines, social bonds/rivalries, settlement expansion. | Inhabitants form autonomous daily routines without micromanagement. |
| **Eden 0.3** | Ecosystem & Shocks | 4 seasons, ground water saturation, soil depletion, blight, storms, dynamic market barter. | Civilization survives or collapses naturally during multi-season shifts. |
| **Eden 0.4** | Natural Language God Mode | LLM semantic parser converting prompts into validated simulation actions; prompt replay. | 95%+ command parse accuracy with zero illegal state injections. |
| **Eden 0.5** | Community & Forking | PostgreSQL persistence, public world explorer, 1-click forking, deterministic event timeline scrubbing. | Users explore, fork, and branch another creator's world state seamlessly. |
| **Eden 1.0 / Research** | Social Sim & Experiments | Headless parallel batch runner, Monte-Carlo stability matrix, Gini coefficient & cooperation graphs. | Automated evaluation of cooperation emergence under drought scenarios. |

---

## 2. Architectural Blueprint Across Phases

```mermaid
flowchart TD
    subgraph Frontend["React 19 + TypeScript + Phaser 3 + Tailwind CSS"]
        UI["HUD: Stats, Timeline, Chronicle, Lab Bar"]
        Game["Phaser 3 Canvas: Diamond Isometric Projection"]
        Inspector["Trait, Inventory & Relationship Inspector"]
        GodPrompt["Natural Language God Mode Prompt"]
    end

    subgraph API["FastAPI Application Layer"]
        Rest["REST Endpoints: /worlds, /actions, /fork, /export"]
        WS["WebSocket Stream: State Deltas & Event Stream"]
        LLMParser["LLM Prompt-to-Action Parser (Validated Schemas)"]
    end

    subgraph Engine["Deterministic Python Simulation Engine"]
        Clock["World Clock & Seasonal Engine"]
        Eco["Soil Fertility, Moisture & Economy Regeneration"]
        AStar["Hierarchical A* Pathfinding"]
        Utility["Multi-Agent Utility & Relationship Solver"]
    end

    subgraph Persistence["Storage & Experimentation"]
        PG[(PostgreSQL: Users, Worlds, Snapshots)]
        EventLog[(Chronicle & Event Stream)]
        Metrics[(Research Metrics: Gini, Survival, Trade Volume)]
    end

    Frontend <-->|REST & WebSockets| API
    API -->|Commands & Prompts| LLMParser
    LLMParser -->|Validated Simulation Actions| Engine
    API <-->|Authoritative State| Engine
    Engine -->|Periodic Snapshots & Events| Persistence
```

---

## 3. Deep-Dive Phase Specifications

### Phase 1 — Make the World Alive (Eden 0.2)
- **Trait Profiles**: Each agent receives 4 personality axes: `industriousness` (work vs. rest threshold), `sociability` (cooperation vs. isolation preference), `caution` (danger avoidance), and `adaptability` (willingness to switch roles).
- **Emergent Roles & Specialization**: Inhabitants choose or change professions (`farmer`, `woodcutter`, `stonemason`, `builder`, `trader`) based on community shortages and personal utility.
- **Settlement Expansion**: When food and shelter reach surplus, inhabitants establish new cottages, construct storage granaries, and connect them with stone paths.
- **Social Graph**: Memory entries influence a continuous relationship matrix $[-1.0, 1.0]$. Positive acts (gifting rations, helping build) produce trust; resource hoarding in famine produces rivalry.

### Phase 2 — Dynamic Ecosystem & Environmental Shocks (Eden 0.3)
- **Four Seasons Cycle**: Spring (high crop growth), Summer (high evaporation), Autumn (harvest bounty), and Winter (snow, freezing rivers, crop dormancy requiring storehouse grain reserves).
- **Soil & Hydrology Dynamics**: Farmland loses fertility if farmed continuously without crop rotation; heavy rainfall restores river basins and spreads groundwater tables.
- **Unpredictable Calamities**:
  - *Drought*: Water table recedes, farmland dries, travel costs increase.
  - *Crop Blight*: Specific field crops perish, forcing emergency foraging and ration distribution.
  - *Wildfire / Gale*: Forests ignite, threatening wooden cottages and forcing inhabitants to form bucket brigades.

### Phase 3 & 4 — Cognitive Memory & Natural Language Control (Eden 0.4)
- **Bounded Episodic Memory**: Inhabitants retain rolling episodic recollections (`"Helped by Cora on Day 3"`, `"Lost home in Winter 1"`), biasing their cooperation utility calculations.
- **Natural Language "God Mode" Interpreter**:
  - The visitor types: *"Trigger a severe 20-tick drought and provide emergency timber reserves to help them adapt."*
  - An LLM translates the query into a structured payload:
    ```json
    {
      "action": "batch_intervention",
      "weather": "drought",
      "duration_ticks": 20,
      "resource_grant": { "wood": 60 },
      "target_coords": [16, 15]
    }
    ```
  - The engine validates schema boundaries, ensuring the world remains strictly simulation-governed and deterministic.

### Phase 5 & 6 — Social Civilizations & Scientific Research Layer (Eden 0.5 – 1.0)
- **Public Civilization Gallery**: Filter community worlds by longevity, population scale, architecture density, and survival resilience.
- **Deterministic Forking**: Clone any public civilization at Tick $T$ with its exact PRNG state. Experiment with alternative interventions (*"What if they prioritized stone masonry over farming in Year 2?"*).
- **Headless Experimentation Suite**: Run 1,000 parallel simulations at 100× speed without graphics to evaluate sociological hypotheses:
  - *Experiment A*: Cooperation emergence vs. resource abundance thresholds.
  - *Experiment B*: Wealth inequality (Gini coefficient) under specialized trade vs. communal storehouses.
  - *Experiment C*: Population survival rates under seasonal volatility.
