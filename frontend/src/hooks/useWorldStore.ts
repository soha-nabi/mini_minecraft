import { create } from 'zustand';
import { worldApi } from '../services/api';
import type {
  ActiveTool,
  AgentData,
  BuildingData,
  EnvironmentData,
  MissionData,
  SimulationEventData,
  TileData,
  WorldActionPayload,
  WorldStateData,
} from '../types/world';

interface WorldStoreState {
  world: WorldStateData | null;
  connected: boolean;
  loading: boolean;
  error: string | null;
  selectedAgentId: number | null;
  selectedTile: { x: number; y: number } | null;
  activeTool: ActiveTool;
  showWelcomeBanner: boolean;
  showMissionModal: boolean;
  cameraActionSeq: { kind: 'zoomIn' | 'zoomOut' | 'center'; seq: number } | null;

  setWorldSnapshot: (snapshot: WorldStateData) => void;
  applyTickUpdate: (payload: {
    tick: number;
    population: number;
    food: number;
    water: number;
    wood: number;
    storehouse_food?: number;
    storehouse_wood?: number;
    civilization_points?: number;
    environment: EnvironmentData;
    buildings?: BuildingData[];
    agents?: AgentData[];
    missions?: MissionData[];
    changed_tiles?: TileData[];
    events?: SimulationEventData[];
    running?: boolean;
    speed?: number;
  }) => void;
  setStatus: (running: boolean, speed: number) => void;
  setConnected: (connected: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  selectAgent: (agentId: number | null) => void;
  selectTile: (coords: { x: number; y: number } | null) => void;
  setActiveTool: (tool: ActiveTool) => void;
  dismissWelcomeBanner: () => void;
  toggleMissionModal: () => void;
  triggerCamera: (kind: 'zoomIn' | 'zoomOut' | 'center') => void;

  fetchInitialWorld: (worldId?: string) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  stepOnce: () => Promise<void>;
  changeSpeed: (speed: number) => Promise<void>;
  resetWorld: (seed?: number) => Promise<void>;
  performWorldAction: (action: WorldActionPayload) => Promise<void>;
  activateMission: (missionId: string) => Promise<void>;
  exportWorldJson: () => Promise<void>;
  importWorldJson: (jsonText: string) => Promise<void>;
}

export const useWorldStore = create<WorldStoreState>((set, get) => ({
  world: null,
  connected: false,
  loading: true,
  error: null,
  selectedAgentId: null,
  selectedTile: null,
  activeTool: { mode: 'inspect' },
  showWelcomeBanner: true,
  showMissionModal: false,
  cameraActionSeq: null,

  setWorldSnapshot: (snapshot) =>
    set({
      world: snapshot,
      loading: false,
      error: null,
    }),

  applyTickUpdate: (payload) =>
    set((state) => {
      if (!state.world) return state;
      const nextTiles = state.world.tiles.map((row) => row);
      if (payload.changed_tiles && payload.changed_tiles.length > 0) {
        const cloned = state.world.tiles.map((row) => [...row]);
        for (const t of payload.changed_tiles) {
          if (cloned[t.y]?.[t.x]) {
            cloned[t.y][t.x] = t;
          }
        }
        nextTiles.splice(0, nextTiles.length, ...cloned);
      }

      const incomingEvents = payload.events ?? [];
      const mergedEvents =
        incomingEvents.length > 0
          ? [...state.world.events, ...incomingEvents].slice(-250)
          : state.world.events;

      return {
        world: {
          ...state.world,
          tick: payload.tick,
          population: payload.population ?? state.world.population,
          food: payload.food ?? state.world.food,
          water: payload.water ?? state.world.water,
          wood: payload.wood ?? state.world.wood,
          storehouse_food: payload.storehouse_food ?? state.world.storehouse_food,
          storehouse_wood: payload.storehouse_wood ?? state.world.storehouse_wood,
          civilization_points: payload.civilization_points ?? state.world.civilization_points ?? 0,
          environment: payload.environment ?? state.world.environment,
          buildings: payload.buildings ?? state.world.buildings,
          agents: payload.agents ?? state.world.agents,
          missions: payload.missions ?? state.world.missions,
          tiles: nextTiles,
          events: mergedEvents,
          running: payload.running ?? state.world.running,
          speed: payload.speed ?? state.world.speed,
        },
      };
    }),

  setStatus: (running, speed) =>
    set((state) =>
      state.world
        ? { world: { ...state.world, running, speed } }
        : state,
    ),

  setConnected: (connected) => set({ connected }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  selectAgent: (agentId) =>
    set({
      selectedAgentId: agentId,
      selectedTile: null,
    }),

  selectTile: (coords) =>
    set({
      selectedTile: coords,
      selectedAgentId: null,
    }),

  setActiveTool: (tool) => set({ activeTool: tool }),
  dismissWelcomeBanner: () => set({ showWelcomeBanner: false }),
  toggleMissionModal: () => set((s) => ({ showMissionModal: !s.showMissionModal })),

  triggerCamera: (kind) =>
    set((state) => ({
      cameraActionSeq: { kind, seq: (state.cameraActionSeq?.seq ?? 0) + 1 },
    })),

  fetchInitialWorld: async (worldId = 'eden-001') => {
    set({ loading: true, error: null });
    try {
      const data = await worldApi.getWorld(worldId);
      set({ world: data, loading: false });
    } catch (err) {
      console.warn('Backend unavailable, generating local fallback world...', err);
      // Generate immediate local fallback Eden world so UI never hangs on blank screen
      const fallback = createLocalFallbackEden();
      set({
        world: fallback,
        loading: false,
        error: 'Backend offline: Running in offline client mode. Start backend on port 8000 for live multi-client sync.',
      });
    }
  },

  togglePlayPause: async () => {
    const world = get().world;
    if (!world) return;
    set({ showWelcomeBanner: false });
    try {
      if (world.running) {
        const res = await worldApi.pauseWorld(world.id);
        set((s) => (s.world ? { world: { ...s.world, running: res.running } } : s));
      } else {
        const res = await worldApi.startWorld(world.id);
        set((s) => (s.world ? { world: { ...s.world, running: res.running } } : s));
      }
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to toggle simulation' });
    }
  },

  stepOnce: async () => {
    const world = get().world;
    if (!world) return;
    set({ showWelcomeBanner: false });
    try {
      await worldApi.stepWorld(world.id);
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to step simulation' });
    }
  },

  changeSpeed: async (speed) => {
    const world = get().world;
    if (!world) return;
    try {
      const res = await worldApi.setSpeed(world.id, speed);
      set((s) => (s.world ? { world: { ...s.world, speed: res.speed } } : s));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to set simulation speed' });
    }
  },

  resetWorld: async (seed) => {
    const world = get().world;
    if (!world) return;
    try {
      const fresh = await worldApi.resetWorld(world.id, seed);
      set({ world: fresh, selectedAgentId: null, selectedTile: null });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to reset world' });
    }
  },

  performWorldAction: async (action) => {
    const world = get().world;
    if (!world) return;
    try {
      await worldApi.applyAction(world.id, action);
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'World action failed' });
    }
  },

  activateMission: async (missionId: string) => {
    const world = get().world;
    if (!world) return;
    try {
      await worldApi.activateMission(world.id, missionId);
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to accept mission' });
    }
  },

  exportWorldJson: async () => {
    const world = get().world;
    if (!world) return;
    try {
      const exported = await worldApi.exportWorld(world.id);
      const blob = new Blob([JSON.stringify(exported, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${world.id}-tick-${world.tick}.world.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to export world JSON' });
    }
  },

  importWorldJson: async (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      const restored = await worldApi.importWorld(parsed);
      set({ world: restored, selectedAgentId: null, selectedTile: null, error: null });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Invalid world JSON file' });
    }
  },
}));

function createLocalFallbackEden(): WorldStateData {
  const width = 32;
  const height = 32;
  const tiles: TileData[][] = [];

  for (let y = 0; y < height; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < width; x++) {
      let terrain: TileData['terrain'] = 'grassland';
      const resource: Record<string, number> = {};

      if (Math.abs(x - (10 + Math.sin(y * 0.25) * 3)) <= 1) {
        terrain = 'water';
      } else if (Math.abs(x - (10 + Math.sin(y * 0.25) * 3)) === 2) {
        terrain = 'sand';
      } else if ((x - 26) ** 2 + (y - 4) ** 2 <= 20) {
        terrain = 'mountain';
        resource.stone = 25;
      } else if (x <= 5 || (x >= 23 && y >= 16)) {
        terrain = 'forest';
        resource.wood = 18;
      } else if (x >= 15 && x <= 20 && y >= 17 && y <= 19) {
        terrain = 'farmland';
        resource.food = 18;
      } else {
        resource.food = 3;
      }

      row.push({
        x,
        y,
        terrain,
        fertility: 0.7,
        elevation: terrain === 'mountain' ? 0.9 : terrain === 'water' ? -0.2 : 0.2,
        moisture: terrain === 'water' ? 1.0 : 0.5,
        resource,
        building_id: null,
        road: (y === 15 && x >= 14 && x <= 20) || (x === 17 && y >= 13 && y <= 17),
      });
    }
    tiles.push(row);
  }

  const buildings: BuildingData[] = [
    { id: 'bld-storehouse', kind: 'storehouse', x: 18, y: 14, owner_id: null, durability: 100 },
    { id: 'bld-well', kind: 'well', x: 16, y: 16, owner_id: null, durability: 100 },
    { id: 'bld-house-1', kind: 'house', x: 15, y: 14, owner_id: 1, durability: 100 },
    { id: 'bld-house-2', kind: 'house', x: 16, y: 13, owner_id: 2, durability: 100 },
    { id: 'bld-house-3', kind: 'house', x: 19, y: 14, owner_id: 3, durability: 100 },
    { id: 'bld-house-4', kind: 'house', x: 20, y: 16, owner_id: 4, durability: 100 },
    { id: 'bld-house-5', kind: 'house', x: 15, y: 16, owner_id: 5, durability: 100 },
  ];

  for (const b of buildings) {
    tiles[b.y][b.x].building_id = b.id;
    tiles[b.y][b.x].terrain = 'grassland';
  }

  const agentNames = [
    'Alden', 'Bryn', 'Cora', 'Dorian', 'Elara', 'Finn', 'Greta', 'Hale',
    'Iris', 'Jasper', 'Kael', 'Lyra', 'Milo', 'Nora', 'Orin', 'Petra',
    'Rowan', 'Sera', 'Theo', 'Vera'
  ];

  const agents: AgentData[] = agentNames.map((name, i) => ({
    id: i + 1,
    name,
    role: ['farmer', 'builder', 'forager', 'woodcutter', 'scout'][i % 5],
    x: 15 + (i % 5),
    y: 14 + Math.floor(i / 5),
    prev_x: 15 + (i % 5),
    prev_y: 14 + Math.floor(i / 5),
    health: 100,
    energy: 90,
    hunger: 15,
    thirst: 15,
    inventory: { food: 5, wood: 1, stone: 0 },
    goal: 'explore',
    current_action: 'idle',
    action_reason: 'Settled in Eden',
    target: null,
    home_id: i < 5 ? buildings[i + 2].id : null,
    alive: true,
    color_index: i % 6,
    memory: ['Arrived at Eden settlement'],
    relationships: {},
  }));

  return {
    id: 'eden-001',
    name: 'Eden',
    width,
    height,
    seed: 42,
    tick: 0,
    food: 120,
    water: 620,
    wood: 60,
    storehouse_food: 120,
    storehouse_wood: 60,
    population: 20,
    tiles,
    buildings,
    agents,
    environment: {
      day: 1,
      tick_in_day: 6,
      ticks_per_day: 24,
      phase: 'day',
      weather: 'clear',
      rainfall: 0.5,
      temperature: 21,
    },
    events: [
      {
        id: 'evt-0',
        tick: 0,
        day: 1,
        event_type: 'world_created',
        description: 'Eden initialized with 20 inhabitants.',
        agent_id: null,
        x: null,
        y: null,
        payload: {},
      },
    ],
    running: false,
    speed: 1,
  };
}
