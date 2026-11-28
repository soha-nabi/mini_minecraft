# Eden 0.1 — Simulation Rules

## World Grid
- **Dimensions:** 32 × 32 isometric tiles.
- **Terrain types:** `grassland`, `forest`, `water`, `mountain`, `sand`, `farmland`.
- **Passability:** `water` and `mountain` tiles are impassable. Agents drink from tiles adjacent to `water` (or settlement wells/water stores).

## Inhabitant Needs & Utility Policy
Each tick updates every living inhabitant:
- `hunger` increases (`+1.8` active, `+0.8` resting). Starvation damages `health` when `hunger >= 95`.
- `thirst` increases (`+2.4` active, `+1.2` resting). Dehydration damages `health` when `thirst >= 95`.
- `energy` decreases while moving/working and recovers while resting (faster inside/near a shelter).

Each agent evaluates feasible actions using utility scoring:
$$U(a) = w_1 N(a) + w_2 R(a) + w_3 S(a) - w_4 C(a)$$

- **Drink:** Move to/drink from river-adjacent tile or settlement water.
- **Eat:** Consume carried food or travel to farmland/settlement stores.
- **Rest:** Recover energy, preferring own shelter or nearest house at night.
- **Gather Food:** Harvest from `farmland` or forage on fertile `grassland`.
- **Gather Wood:** Harvest timber from `forest` tiles.
- **Build Shelter:** Construct a house on passable `grassland` when wood >= 6 and agent lacks shelter.
- **Cooperate:** Share carried food with a hungry nearby inhabitant.
- **Explore:** Patrol/wander along passable tiles via A* pathfinding.

## Day/Night & Environment
- 24 ticks per day (`dawn`, `day`, `dusk`, `night`).
- Weather alternates deterministically between `clear` and `rain` (or can be triggered from the World Laboratory bar).
- `rain` boosts moisture, farmland food regeneration, and river reserves.
