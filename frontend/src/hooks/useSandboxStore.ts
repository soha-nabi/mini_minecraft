import { create } from 'zustand';
import { WorldStorage } from '../services/storage';
import type {
  AIInhabitant3D,
  CraftingRecipe,
  FullWorldSaveData,
  HostileCreature3D,
  InventoryItem,
  ItemType,
  PlayerStats,
  SavedWorldMetadata,
  SurvivalMission,
} from '../types/sandbox';

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Basics
  {
    id: 'wood_planks',
    name: 'Wooden Planks',
    result: 'wood_plank',
    resultCount: 4,
    ingredients: [{ type: 'wood_log', count: 1 }],
    description: 'Basic timber building blocks cut from logs.',
    category: 'basics',
  },
  {
    id: 'sticks',
    name: 'Sticks',
    result: 'stick',
    resultCount: 4,
    ingredients: [{ type: 'wood_plank', count: 2 }],
    description: 'Shafts for tool handles and torches.',
    category: 'basics',
  },
  {
    id: 'torch',
    name: 'Torches',
    result: 'torch',
    resultCount: 4,
    ingredients: [
      { type: 'coal', count: 1 },
      { type: 'stick', count: 1 },
    ],
    description: 'Provides bright light and deters hostile night creatures.',
    category: 'basics',
  },

  // Structures & Architecture
  {
    id: 'wooden_wall',
    name: 'Wooden Wall',
    result: 'wooden_wall',
    resultCount: 2,
    ingredients: [{ type: 'wood_plank', count: 4 }],
    description: 'Fortified perimeter wall to construct secure shelters.',
    category: 'structures',
  },
  {
    id: 'door_wood',
    name: 'Wooden Door',
    result: 'door_wood',
    resultCount: 1,
    ingredients: [{ type: 'wood_plank', count: 6 }],
    description: 'Entrance barrier that allows player passage.',
    category: 'structures',
  },
  {
    id: 'roof_thatch',
    name: 'Sloped Roof',
    result: 'roof_thatch',
    resultCount: 2,
    ingredients: [{ type: 'wood_plank', count: 3 }],
    description: 'Weatherproof roof for cabins and outposts.',
    category: 'structures',
  },
  {
    id: 'crafting_table',
    name: 'Crafting Table',
    result: 'crafting_table',
    resultCount: 1,
    ingredients: [{ type: 'wood_plank', count: 4 }],
    description: 'Advanced workbench for tools and metalwork.',
    category: 'structures',
  },
  {
    id: 'furnace',
    name: 'Stone Furnace',
    result: 'furnace',
    resultCount: 1,
    ingredients: [{ type: 'stone', count: 8 }],
    description: 'Smelt iron ore and roast provisions.',
    category: 'structures',
  },

  // Tools & Weaponry
  {
    id: 'wooden_hoe',
    name: 'Wooden Hoe',
    result: 'wooden_hoe',
    resultCount: 1,
    ingredients: [
      { type: 'wood_plank', count: 2 },
      { type: 'stick', count: 2 },
    ],
    description: 'Till grassy soil into fertile farmland for crops.',
    category: 'tools',
    durability: 40,
  },
  {
    id: 'wooden_axe',
    name: 'Wooden Axe',
    result: 'wooden_axe',
    resultCount: 1,
    ingredients: [
      { type: 'wood_plank', count: 3 },
      { type: 'stick', count: 2 },
    ],
    description: 'Chops wood logs and planks quickly.',
    category: 'tools',
    durability: 50,
  },
  {
    id: 'wooden_pickaxe',
    name: 'Wooden Pickaxe',
    result: 'wooden_pickaxe',
    resultCount: 1,
    ingredients: [
      { type: 'wood_plank', count: 3 },
      { type: 'stick', count: 2 },
    ],
    description: 'Required to break and collect stone & coal ore.',
    category: 'tools',
    durability: 50,
  },
  {
    id: 'wooden_sword',
    name: 'Wooden Sword',
    result: 'wooden_sword',
    resultCount: 1,
    ingredients: [
      { type: 'wood_plank', count: 2 },
      { type: 'stick', count: 1 },
    ],
    description: 'Basic defense weapon against night crawlers.',
    category: 'tools',
    durability: 45,
  },
  {
    id: 'stone_axe',
    name: 'Stone Axe',
    result: 'stone_axe',
    resultCount: 1,
    ingredients: [
      { type: 'stone', count: 3 },
      { type: 'stick', count: 2 },
    ],
    description: 'Durable axe with faster timber clearing.',
    category: 'tools',
    durability: 120,
  },
  {
    id: 'stone_pickaxe',
    name: 'Stone Pickaxe',
    result: 'stone_pickaxe',
    resultCount: 1,
    ingredients: [
      { type: 'stone', count: 3 },
      { type: 'stick', count: 2 },
    ],
    description: 'Sturdy mining tool capable of extracting iron ore.',
    category: 'tools',
    durability: 120,
  },
  {
    id: 'stone_sword',
    name: 'Stone Sword',
    result: 'stone_sword',
    resultCount: 1,
    ingredients: [
      { type: 'stone', count: 2 },
      { type: 'stick', count: 1 },
    ],
    description: 'Deals 25 damage per strike to predators.',
    category: 'tools',
    durability: 100,
  },
  {
    id: 'iron_ingot',
    name: 'Smelt Iron Ingot',
    result: 'iron_ingot',
    resultCount: 1,
    ingredients: [
      { type: 'iron_ore', count: 1 },
      { type: 'coal', count: 1 },
    ],
    description: 'Refined iron metal from raw iron ore.',
    category: 'basics',
  },
  {
    id: 'iron_pickaxe',
    name: 'Iron Pickaxe',
    result: 'iron_pickaxe',
    resultCount: 1,
    ingredients: [
      { type: 'iron_ingot', count: 3 },
      { type: 'stick', count: 2 },
    ],
    description: 'Master tier mining pick with exceptional speed.',
    category: 'tools',
    durability: 250,
  },
  {
    id: 'iron_sword',
    name: 'Iron Sword',
    result: 'iron_sword',
    resultCount: 1,
    ingredients: [
      { type: 'iron_ingot', count: 2 },
      { type: 'stick', count: 1 },
    ],
    description: 'Deadly blade dealing 40 damage.',
    category: 'tools',
    durability: 220,
  },

  // Food & Provisions
  {
    id: 'bread',
    name: 'Bake Bread',
    result: 'bread',
    resultCount: 1,
    ingredients: [{ type: 'wheat', count: 3 }],
    description: 'Hearty baked loaf that restores 35 hunger.',
    category: 'food',
  },
  {
    id: 'cooked_meat',
    name: 'Cooked Meat',
    result: 'cooked_meat',
    resultCount: 1,
    ingredients: [
      { type: 'raw_meat', count: 1 },
      { type: 'coal', count: 1 },
    ],
    description: 'Nutritious roasted meat restoring 45 hunger and 20 health.',
    category: 'food',
  },
];

export const PROGRESSION_MISSIONS: SurvivalMission[] = [
  {
    id: 'm1_gather_wood',
    title: 'Gather 10 Wood',
    description: 'Punch or chop 10 wood logs from the forest trees.',
    targetCount: 10,
    currentCount: 0,
    rewardPoints: 50,
    completed: false,
    type: 'collect',
    unlocked: true,
  },
  {
    id: 'm2_craft_axe',
    title: 'Craft a Wooden Axe',
    description: 'Open Crafting [C], make planks and sticks, then assemble a wooden axe.',
    targetCount: 1,
    currentCount: 0,
    rewardPoints: 75,
    completed: false,
    type: 'craft',
    unlocked: true,
  },
  {
    id: 'm3_collect_stone',
    title: 'Collect 10 Stone',
    description: 'Mine 10 stone blocks using a wooden pickaxe.',
    targetCount: 10,
    currentCount: 0,
    rewardPoints: 100,
    completed: false,
    type: 'collect',
    unlocked: false,
  },
  {
    id: 'm4_build_shelter',
    title: 'Build a Shelter',
    description: 'Place 12 structure blocks (walls, doors, planks) to construct a protected shelter.',
    targetCount: 12,
    currentCount: 0,
    rewardPoints: 150,
    completed: false,
    type: 'build',
    unlocked: false,
  },
  {
    id: 'm5_prepare_food',
    title: 'Prepare Food',
    description: 'Till soil to farm wheat and bake bread, or roast cooked meat at a furnace.',
    targetCount: 1,
    currentCount: 0,
    rewardPoints: 120,
    completed: false,
    type: 'food',
    unlocked: false,
  },
  {
    id: 'm6_survive_night',
    title: 'Survive One Complete Night',
    description: 'Withstand darkness, cold, and nocturnal crawler predators till sunrise.',
    targetCount: 1,
    currentCount: 0,
    rewardPoints: 200,
    completed: false,
    type: 'survive',
    unlocked: false,
  },
];

export interface SandboxStore {
  // Worlds & metadata
  currentWorldId: string;
  currentWorldName: string;
  savedWorldsList: SavedWorldMetadata[];
  isSaving: boolean;
  isWorldManagerOpen: boolean;

  // Survival state
  stats: PlayerStats;
  dayTime: number; // 0 to 1
  dayCount: number;
  isInShelter: boolean;

  // Inventory & Hotbar (0-8 hotbar, 9-26 storage)
  inventory: (InventoryItem | null)[];
  selectedHotbarIndex: number;
  isInventoryOpen: boolean;
  isCraftingOpen: boolean;
  isMissionOpen: boolean;
  activeDialogue: { inhabitant: AIInhabitant3D; text: string } | null;

  // Notifications
  notification: string | null;

  // Missions & Score
  missions: SurvivalMission[];
  civilizationScore: number;

  // Inhabitants & Hostile Creatures
  inhabitants: AIInhabitant3D[];
  hostiles: HostileCreature3D[];

  // Actions
  updateStats: (delta: Partial<PlayerStats>) => void;
  advanceDayTime: (delta: number) => void;
  setIsInShelter: (inShelter: boolean) => void;
  addItem: (type: ItemType, count?: number, maxDurability?: number) => boolean;
  removeItem: (type: ItemType, count?: number) => boolean;
  hasItem: (type: ItemType, count: number) => boolean;
  consumeDurability: (hotbarIdx: number) => void;
  consumeFood: (hotbarIdx: number) => void;
  setSelectedHotbarIndex: (idx: number) => void;
  toggleInventory: () => void;
  toggleCrafting: () => void;
  toggleMissions: () => void;
  toggleWorldManager: () => void;
  setDialogue: (dlg: { inhabitant: AIInhabitant3D; text: string } | null) => void;
  craftItem: (recipe: CraftingRecipe) => boolean;
  trackMissionProgress: (type: SurvivalMission['type'], amount?: number, itemType?: ItemType) => void;
  notify: (msg: string) => void;
  giveGiftToInhabitant: (inhabitantId: number, itemType: ItemType) => void;
  respawnPlayer: () => void;

  // Multi-world storage
  initWorld: (engine: any) => Promise<void>;
  saveCurrentWorld: () => Promise<void>;
  loadWorldById: (id: string) => Promise<boolean>;
  createNewWorld: (name: string) => Promise<void>;
  deleteWorldById: (id: string) => Promise<void>;
  refreshSavedWorlds: () => Promise<void>;
}

export const useSandboxStore = create<SandboxStore>((set, get) => ({
  currentWorldId: 'world_default',
  currentWorldName: 'The Lost Island',
  savedWorldsList: [],
  isSaving: false,
  isWorldManagerOpen: false,

  stats: {
    health: 100,
    hunger: 90,
    thirst: 90,
    stamina: 100,
    isDead: false,
  },
  dayTime: 0.22,
  dayCount: 1,
  isInShelter: false,

  inventory: [
    { id: 'start_axe', type: 'wooden_axe', count: 1, maxStack: 1, isBlock: false, name: 'Wooden Axe', durability: 50, maxDurability: 50 },
    { id: 'start_pick', type: 'wooden_pickaxe', count: 1, maxStack: 1, isBlock: false, name: 'Wooden Pickaxe', durability: 50, maxDurability: 50 },
    { id: 'start_planks', type: 'wood_plank', count: 24, maxStack: 64, isBlock: true, name: 'Wooden Planks' },
    { id: 'start_stone', type: 'stone', count: 16, maxStack: 64, isBlock: true, name: 'Stone' },
    { id: 'start_dirt', type: 'dirt', count: 16, maxStack: 64, isBlock: true, name: 'Dirt' },
    { id: 'start_torch', type: 'torch', count: 8, maxStack: 64, isBlock: true, name: 'Torches' },
    { id: 'start_door', type: 'door_wood', count: 2, maxStack: 16, isBlock: true, name: 'Wooden Door' },
    { id: 'start_apple', type: 'apple', count: 6, maxStack: 16, isBlock: false, name: 'Red Apple' },
    { id: 'start_seeds', type: 'wheat_seeds', count: 8, maxStack: 64, isBlock: false, name: 'Wheat Seeds' },
    ...Array<InventoryItem | null>(18).fill(null),
  ],
  selectedHotbarIndex: 0,
  isInventoryOpen: false,
  isCraftingOpen: false,
  isMissionOpen: false,
  activeDialogue: null,
  notification: 'Synthetic World 0.2: Press Space to jump, E to interact, C to craft, B/Right-Click to build!',
  missions: PROGRESSION_MISSIONS,
  civilizationScore: 0,

  inhabitants: [
    {
      id: 0,
      name: 'Soha',
      role: 'Master Architect & Botanist',
      x: 3,
      y: 2,
      z: 3,
      targetX: 3,
      targetZ: 3,
      hunger: 10,
      mood: 'Joyful',
      dialogue: 'Hi! Welcome to my Minecraft island! I love crafting floral gardens, cozy cabins, and towering shelters. Take some building supplies and let us build together!',
      relationship: 60,
      inventory: { wood_plank: 24, torch: 8, apple: 4, wheat_seeds: 6 },
      color: '#ea580c',
      avatar: '/assets/characters/soha.svg',
    },
    {
      id: 1,
      name: 'Alden',
      role: 'Master Builder',
      x: 6,
      y: 2,
      z: 6,
      targetX: 6,
      targetZ: 6,
      hunger: 20,
      mood: 'Friendly',
      dialogue: 'Greetings explorer! Build a secure shelter with walls and a door before nightfall.',
      relationship: 15,
      inventory: { wooden_wall: 4, door_wood: 1 },
      color: '#10b981',
    },
    {
      id: 2,
      name: 'Elara',
      role: 'Island Farmer',
      x: -8,
      y: 2,
      z: 10,
      targetX: -8,
      targetZ: 10,
      hunger: 30,
      mood: 'Helpful',
      dialogue: 'Till grassy earth with a wooden hoe, plant wheat seeds, and harvest bread to survive!',
      relationship: 10,
      inventory: { wheat_seeds: 5, wheat: 3 },
      color: '#f59e0b',
    },
    {
      id: 3,
      name: 'Finn',
      role: 'Deep Quarry Scout',
      x: 12,
      y: 3,
      z: -10,
      targetX: 12,
      targetZ: -10,
      hunger: 15,
      mood: 'Watchful',
      dialogue: 'Night crawlers prowl in the dark! Craft torches to light your perimeter and keep a sword ready.',
      relationship: 20,
      inventory: { coal: 3, stone: 8 },
      color: '#3b82f6',
    },
  ],

  hostiles: [],

  updateStats: (delta) =>
    set((state) => {
      const nextHealth = Math.max(0, Math.min(100, state.stats.health + (delta.health ?? 0)));
      const isDead = nextHealth <= 0;
      if (isDead && !state.stats.isDead) {
        get().notify('You perished! Click Respawn to return to the island spawn point.');
      }
      return {
        stats: {
          health: nextHealth,
          hunger: Math.max(0, Math.min(100, state.stats.hunger + (delta.hunger ?? 0))),
          thirst: Math.max(0, Math.min(100, state.stats.thirst + (delta.thirst ?? 0))),
          stamina: Math.max(0, Math.min(100, state.stats.stamina + (delta.stamina ?? 0))),
          isDead,
        },
      };
    }),

  advanceDayTime: (delta) =>
    set((state) => {
      let nextTime = state.dayTime + delta;
      let nextDay = state.dayCount;
      if (nextTime >= 1.0) {
        nextTime -= 1.0;
        nextDay += 1;
        get().trackMissionProgress('survive', 1);
        get().notify(`Day ${nextDay} breaks over ${state.currentWorldName}!`);
        // Auto-save periodically on day change
        void get().saveCurrentWorld();
      }
      return { dayTime: nextTime, dayCount: nextDay };
    }),

  setIsInShelter: (inShelter) => set({ isInShelter: inShelter }),

  addItem: (type, count = 1, maxDurability) => {
    let remaining = count;
    const inv = [...get().inventory];
    const isBlock = [
      'grass', 'dirt', 'stone', 'coal_ore', 'iron_ore', 'wood_log',
      'wood_plank', 'leaves', 'sand', 'water', 'glass', 'crafting_table',
      'furnace', 'wooden_wall', 'door_wood', 'roof_thatch', 'torch', 'farmland'
    ].includes(type);

    const displayName = type
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    const maxStack = maxDurability ? 1 : 64;

    // Stack in existing slot if stackable
    if (!maxDurability) {
      for (let i = 0; i < inv.length; i++) {
        const slot = inv[i];
        if (slot && slot.type === type && slot.count < slot.maxStack && !slot.durability) {
          const canAdd = Math.min(remaining, slot.maxStack - slot.count);
          slot.count += canAdd;
          remaining -= canAdd;
          if (remaining <= 0) break;
        }
      }
    }

    // Fill empty slots
    if (remaining > 0) {
      for (let i = 0; i < inv.length; i++) {
        if (!inv[i]) {
          const addAmount = maxDurability ? 1 : Math.min(remaining, maxStack);
          inv[i] = {
            id: `item_${Date.now()}_${Math.random()}`,
            type,
            count: addAmount,
            maxStack,
            isBlock,
            name: displayName,
            durability: maxDurability,
            maxDurability,
          };
          remaining -= addAmount;
          if (remaining <= 0) break;
        }
      }
    }

    set({ inventory: inv });
    get().notify(`+${count} ${displayName}`);

    if (type === 'wood_log') {
      get().trackMissionProgress('collect', count, 'wood_log');
    } else if (type === 'stone') {
      get().trackMissionProgress('collect', count, 'stone');
    }

    return remaining <= 0;
  },

  removeItem: (type, count = 1) => {
    let toRemove = count;
    const inv = [...get().inventory];
    const activeIdx = get().selectedHotbarIndex;
    const activeSlot = inv[activeIdx];

    // Prioritize active hotbar slot if it matches
    if (activeSlot && activeSlot.type === type) {
      const take = Math.min(toRemove, activeSlot.count);
      activeSlot.count -= take;
      toRemove -= take;
      if (activeSlot.count <= 0) {
        inv[activeIdx] = null;
      }
    }

    if (toRemove > 0) {
      for (let i = inv.length - 1; i >= 0; i--) {
        const slot = inv[i];
        if (slot && slot.type === type) {
          const take = Math.min(toRemove, slot.count);
          slot.count -= take;
          toRemove -= take;
          if (slot.count <= 0) inv[i] = null;
          if (toRemove <= 0) break;
        }
      }
    }

    if (toRemove <= 0) {
      set({ inventory: inv });
      return true;
    }
    return false;
  },

  hasItem: (type, count) => {
    const total = get().inventory.reduce((sum, slot) => {
      return slot && slot.type === type ? sum + slot.count : sum;
    }, 0);
    return total >= count;
  },

  consumeDurability: (hotbarIdx) => {
    const inv = [...get().inventory];
    const item = inv[hotbarIdx];
    if (item && item.durability !== undefined) {
      item.durability -= 1;
      if (item.durability <= 0) {
        get().notify(`Your ${item.name} broke!`);
        inv[hotbarIdx] = null;
      }
      set({ inventory: inv });
    }
  },

  consumeFood: (hotbarIdx) => {
    const inv = [...get().inventory];
    const item = inv[hotbarIdx];
    if (!item) return;

    if (item.type === 'apple') {
      get().updateStats({ hunger: 20, health: 5 });
      get().notify('Ate Red Apple (+20 Hunger, +5 Health)');
    } else if (item.type === 'bread') {
      get().updateStats({ hunger: 35, health: 10 });
      get().notify('Ate Baked Bread (+35 Hunger, +10 Health)');
    } else if (item.type === 'cooked_meat') {
      get().updateStats({ hunger: 45, health: 25 });
      get().notify('Ate Savory Cooked Meat (+45 Hunger, +25 Health)');
    } else if (item.type === 'raw_meat') {
      get().updateStats({ hunger: 15, health: -8 });
      get().notify('Ate Raw Meat (+15 Hunger, Food Poisoning -8 Health)');
    } else {
      return;
    }

    item.count -= 1;
    if (item.count <= 0) inv[hotbarIdx] = null;
    set({ inventory: inv });
  },

  setSelectedHotbarIndex: (idx) => set({ selectedHotbarIndex: idx }),
  toggleInventory: () => set((s) => ({ isInventoryOpen: !s.isInventoryOpen, isCraftingOpen: false })),
  toggleCrafting: () => set((s) => ({ isCraftingOpen: !s.isCraftingOpen, isInventoryOpen: false })),
  toggleMissions: () => set((s) => ({ isMissionOpen: !s.isMissionOpen })),
  toggleWorldManager: () => set((s) => ({ isWorldManagerOpen: !s.isWorldManagerOpen })),
  setDialogue: (dlg) => set({ activeDialogue: dlg }),

  craftItem: (recipe) => {
    for (const ing of recipe.ingredients) {
      if (!get().hasItem(ing.type, ing.count)) {
        get().notify(`Missing required: ${ing.count}x ${ing.type}`);
        return false;
      }
    }
    for (const ing of recipe.ingredients) {
      get().removeItem(ing.type, ing.count);
    }
    get().addItem(recipe.result, recipe.resultCount, recipe.durability);
    get().notify(`Crafted ${recipe.resultCount}x ${recipe.name}!`);

    if (recipe.result === 'wooden_axe') {
      get().trackMissionProgress('craft', 1, 'wooden_axe');
    }
    if (recipe.result === 'bread' || recipe.result === 'cooked_meat') {
      get().trackMissionProgress('food', 1, recipe.result);
    }
    return true;
  },

  trackMissionProgress: (type, amount = 1, itemType) => {
    set((state) => {
      let updatedPoints = state.civilizationScore;
      let missionUnlocked = false;

      const missions = state.missions.map((m) => {
        if (!m.unlocked || m.completed || m.type !== type) return m;

        if (m.id === 'm1_gather_wood' && itemType !== 'wood_log') return m;
        if (m.id === 'm2_craft_axe' && itemType !== 'wooden_axe') return m;
        if (m.id === 'm3_collect_stone' && itemType !== 'stone') return m;

        const nextCount = Math.min(m.targetCount, m.currentCount + amount);
        const isDone = nextCount >= m.targetCount;
        if (isDone && !m.completed) {
          updatedPoints += m.rewardPoints;
          get().notify(`Quest Complete: "${m.title}" (+${m.rewardPoints} Pts)!`);
          missionUnlocked = true;
        }
        return {
          ...m,
          currentCount: nextCount,
          completed: isDone,
        };
      });

      // Cascade unlocks
      if (missionUnlocked) {
        if (missions[0].completed) missions[1].unlocked = true;
        if (missions[1].completed) missions[2].unlocked = true;
        if (missions[2].completed) missions[3].unlocked = true;
        if (missions[3].completed) missions[4].unlocked = true;
        if (missions[4].completed) missions[5].unlocked = true;
      }

      return { missions, civilizationScore: updatedPoints };
    });
  },

  notify: (msg) => {
    set({ notification: msg });
    setTimeout(() => {
      if (get().notification === msg) set({ notification: null });
    }, 4000);
  },

  giveGiftToInhabitant: (inhabitantId, itemType) => {
    if (!get().hasItem(itemType, 1)) return;
    get().removeItem(itemType, 1);
    set((state) => ({
      inhabitants: state.inhabitants.map((inh) => {
        if (inh.id === inhabitantId) {
          const nextRel = Math.min(100, inh.relationship + 25);
          return {
            ...inh,
            relationship: nextRel,
            mood: 'Allied & Grateful',
            dialogue: `Thank you friend! Your generosity secures our alliance. (+25 Trust)`,
          };
        }
        return inh;
      }),
    }));
    get().notify(`Gave ${itemType} to villager! Friendship strengthened.`);
  },

  respawnPlayer: () => {
    set(() => ({
      stats: {
        health: 100,
        hunger: 80,
        thirst: 80,
        stamina: 100,
        isDead: false,
      },
    }));
    const engine = (window as unknown as { __gameEngine3D?: { respawn: () => void } }).__gameEngine3D;
    if (engine) engine.respawn();
    get().notify('Respawned at settlement camp!');
  },

  saveCurrentWorld: async () => {
    const s = get();
    set({ isSaving: true });
    try {
      const engine = (window as unknown as {
        __gameEngine3D?: {
          playerPos: { x: number; y: number; z: number };
          yaw: number;
          pitch: number;
          world: { blocks: Map<string, any> };
        };
      }).__gameEngine3D;

      const playerPos: [number, number, number] = engine
        ? [engine.playerPos.x, engine.playerPos.y, engine.playerPos.z]
        : [0, 6, 0];
      const playerYaw = engine ? engine.yaw : 0;
      const playerPitch = engine ? engine.pitch : 0;
      const blocksDelta: [string, any][] =
        engine && engine.world
          ? Array.from(engine.world.blocks.entries())
          : [];

      const saveData: FullWorldSaveData = {
        metadata: {
          id: s.currentWorldId,
          name: s.currentWorldName,
          lastPlayed: Date.now(),
          dayCount: s.dayCount,
          score: s.civilizationScore,
        },
        player: {
          position: playerPos,
          yaw: playerYaw,
          pitch: playerPitch,
          stats: s.stats,
          inventory: s.inventory,
          selectedHotbarIndex: s.selectedHotbarIndex,
        },
        environment: {
          dayTime: s.dayTime,
          dayCount: s.dayCount,
        },
        blocksDelta,
        inhabitants: s.inhabitants,
        missions: s.missions,
        civilizationScore: s.civilizationScore,
      };
      await WorldStorage.saveWorld(saveData);
      await get().refreshSavedWorlds();
      get().notify(`World "${s.currentWorldName}" saved safely!`);
    } catch (err) {
      console.error(err);
      get().notify('Failed to save world to browser storage.');
    } finally {
      set({ isSaving: false });
    }
  },

  loadWorldById: async (id) => {
    try {
      const data = await WorldStorage.loadWorld(id);
      if (!data) return false;
      set({
        currentWorldId: data.metadata.id,
        currentWorldName: data.metadata.name,
        stats: data.player.stats,
        inventory: data.player.inventory,
        selectedHotbarIndex: data.player.selectedHotbarIndex,
        dayTime: data.environment.dayTime,
        dayCount: data.environment.dayCount,
        inhabitants: data.inhabitants,
        missions: data.missions,
        civilizationScore: data.civilizationScore,
      });

      const engine = (window as unknown as {
        __gameEngine3D?: { loadWorld: (d: FullWorldSaveData) => void };
      }).__gameEngine3D;
      if (engine) {
        engine.loadWorld(data);
      }

      get().notify(`Loaded world "${data.metadata.name}"!`);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  },

  createNewWorld: async (name) => {
    const id = `world_${Date.now()}`;
    set({
      currentWorldId: id,
      currentWorldName: name || 'New Realm',
      stats: { health: 100, hunger: 90, thirst: 90, stamina: 100, isDead: false },
      dayTime: 0.22,
      dayCount: 1,
      civilizationScore: 0,
      missions: PROGRESSION_MISSIONS,
    });
    await get().saveCurrentWorld();
  },

  deleteWorldById: async (id) => {
    await WorldStorage.deleteWorld(id);
    await get().refreshSavedWorlds();
    get().notify('World deleted.');
  },

  refreshSavedWorlds: async () => {
    const list = await WorldStorage.listWorlds();
    set({ savedWorldsList: list });
  },

  initWorld: async (engine: any) => {
    try {
      await get().refreshSavedWorlds();
      const worlds = await WorldStorage.listWorlds();
      if (worlds.length > 0) {
        const lastWorld = worlds[0];
        const data = await WorldStorage.loadWorld(lastWorld.id);
        if (data) {
          set({
            currentWorldId: data.metadata.id,
            currentWorldName: data.metadata.name,
            stats: data.player.stats,
            inventory: data.player.inventory,
            selectedHotbarIndex: data.player.selectedHotbarIndex,
            dayTime: data.environment.dayTime,
            dayCount: data.environment.dayCount,
            inhabitants: data.inhabitants,
            missions: data.missions,
            civilizationScore: data.civilizationScore,
          });
          if (engine && engine.loadWorld) {
            engine.loadWorld(data);
          }
          get().notify(`Restored world "${data.metadata.name}"!`);
          return;
        }
      }
      void get().saveCurrentWorld();
    } catch (err) {
      console.error('Error during auto-load of world:', err);
    }
  },
}));
