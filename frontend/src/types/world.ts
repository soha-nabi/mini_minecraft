export type TerrainType =
  | 'grassland'
  | 'forest'
  | 'water'
  | 'mountain'
  | 'sand'
  | 'farmland';

export type BuildingKind = 'house' | 'storehouse' | 'well' | 'farm_shed';

export type TimePhase = 'dawn' | 'day' | 'dusk' | 'night';

export type WeatherType = 'clear' | 'rain' | 'drought';

export interface TileData {
  x: number;
  y: number;
  terrain: TerrainType;
  fertility: number;
  elevation: number;
  moisture: number;
  resource: Record<string, number>;
  building_id: string | null;
  road: boolean;
}

export interface BuildingData {
  id: string;
  kind: BuildingKind;
  x: number;
  y: number;
  owner_id: number | null;
  durability: number;
}

export interface AgentTraitsData {
  industriousness: number;
  sociability: number;
  caution: number;
  ambition: number;
}

export interface AgentSkillsData {
  farming: number;
  woodcutting: number;
  building: number;
  foraging: number;
}

export interface AgentData {
  id: number;
  name: string;
  role: string;
  traits?: AgentTraitsData;
  skills?: AgentSkillsData;
  schedule_routine?: string;
  x: number;
  y: number;
  prev_x: number;
  prev_y: number;
  health: number;
  energy: number;
  hunger: number;
  thirst: number;
  inventory: Record<string, number>;
  goal: string;
  current_action: string;
  action_reason: string;
  target: [number, number] | null;
  home_id: string | null;
  alive: boolean;
  color_index: number;
  memory: string[];
  relationships: Record<string, number>;
}

export interface EnvironmentData {
  day: number;
  tick_in_day: number;
  ticks_per_day: number;
  phase: TimePhase;
  weather: WeatherType;
  rainfall: number;
  temperature: number;
}

export interface SimulationEventData {
  id: string;
  tick: number;
  day: number;
  event_type: string;
  description: string;
  agent_id: number | null;
  x: number | null;
  y: number | null;
  payload: Record<string, unknown>;
}

export interface MissionObjectiveData {
  id: string;
  description: string;
  target_value: number;
  current_value: number;
  completed: boolean;
  metric_key: string;
}

export interface MissionData {
  id: string;
  title: string;
  description: string;
  category: 'Civilization' | 'Survival' | 'Environment' | 'Social' | 'Experiments';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  reward_points: number;
  objectives: MissionObjectiveData[];
  status: 'available' | 'active' | 'completed' | 'locked';
  progress_percentage: number;
  start_tick: number;
  completed_tick: number | null;
  badge: string;
}

export interface WorldStateData {
  id: string;
  name: string;
  width: number;
  height: number;
  seed: number;
  tick: number;
  food: number;
  water: number;
  wood: number;
  storehouse_food: number;
  storehouse_wood: number;
  civilization_points?: number;
  population: number;
  tiles: TileData[][];
  buildings: BuildingData[];
  agents: AgentData[];
  missions?: MissionData[];
  environment: EnvironmentData;
  events: SimulationEventData[];
  running: boolean;
  speed: number;
}

export type ActiveTool =
  | { mode: 'inspect' }
  | { mode: 'paint_terrain'; terrain: TerrainType }
  | { mode: 'place_building'; buildingKind: BuildingKind };

export interface WorldActionPayload {
  action_type: 'paint_terrain' | 'place_building' | 'trigger_weather' | 'add_resource';
  x?: number;
  y?: number;
  terrain?: TerrainType;
  building_kind?: BuildingKind;
  weather?: WeatherType;
  resource_kind?: 'food' | 'water' | 'wood';
  amount?: number;
}
