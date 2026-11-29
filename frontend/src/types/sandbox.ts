export type BlockType =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'coal_ore'
  | 'iron_ore'
  | 'wood_log'
  | 'wood_plank'
  | 'leaves'
  | 'sand'
  | 'water'
  | 'glass'
  | 'crafting_table'
  | 'furnace'
  | 'door_wood'
  | 'torch'
  | 'farmland'
  | 'wheat_crop_0'
  | 'wheat_crop_1'
  | 'wheat_crop_2'
  | 'wooden_wall'
  | 'roof_thatch';

export type ToolTier = 'hand' | 'wood' | 'stone' | 'iron';

export type ItemType =
  | BlockType
  | 'wood'
  | 'stick'
  | 'coal'
  | 'iron_ingot'
  | 'wheat_seeds'
  | 'wheat'
  | 'bread'
  | 'apple'
  | 'raw_meat'
  | 'cooked_meat'
  | 'wooden_axe'
  | 'wooden_pickaxe'
  | 'stone_axe'
  | 'stone_pickaxe'
  | 'iron_axe'
  | 'iron_pickaxe'
  | 'wooden_sword'
  | 'stone_sword'
  | 'iron_sword'
  | 'wooden_hoe';

export interface InventoryItem {
  id: string;
  type: ItemType;
  count: number;
  maxStack: number;
  isBlock: boolean;
  name: string;
  durability?: number;
  maxDurability?: number;
}

export interface PlayerStats {
  health: number; // 0 - 100
  hunger: number; // 0 - 100
  thirst: number; // 0 - 100
  stamina: number; // 0 - 100
  isDead?: boolean;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  result: ItemType;
  resultCount: number;
  ingredients: { type: ItemType; count: number }[];
  description: string;
  category: 'basics' | 'tools' | 'structures' | 'food';
  durability?: number;
}

export interface SurvivalMission {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  currentCount: number;
  rewardPoints: number;
  completed: boolean;
  type: 'collect' | 'craft' | 'build' | 'survive' | 'food';
  unlocked: boolean;
}

export interface AIInhabitant3D {
  id: number;
  name: string;
  role: string;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetZ: number;
  hunger: number;
  mood: string;
  dialogue: string;
  relationship: number; // -100 to 100 with player
  inventory: Partial<Record<ItemType, number>>;
  color: string;
  avatar?: string;
}

export interface HostileCreature3D {
  id: string;
  type: 'crawler' | 'night_stalker';
  x: number;
  y: number;
  z: number;
  health: number;
  maxHealth: number;
  damage: number;
  speed: number;
  state: 'idle' | 'chase' | 'attack';
}

export interface FloatingDrop {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  z: number;
  rotation: number;
  age: number;
}

export interface SavedWorldMetadata {
  id: string;
  name: string;
  lastPlayed: number;
  dayCount: number;
  score: number;
}

export interface FullWorldSaveData {
  metadata: SavedWorldMetadata;
  player: {
    position: [number, number, number];
    yaw: number;
    pitch: number;
    stats: PlayerStats;
    inventory: (InventoryItem | null)[];
    selectedHotbarIndex: number;
  };
  environment: {
    dayTime: number;
    dayCount: number;
  };
  blocksDelta: [string, BlockType | null][]; // Sparse diff from generator
  inhabitants: AIInhabitant3D[];
  missions: SurvivalMission[];
  civilizationScore: number;
}
