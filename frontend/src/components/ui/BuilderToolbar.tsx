import { useWorldStore } from '../../hooks/useWorldStore';
import {
  CloudRain,
  Flame,
  Home,
  MousePointer,
  Mountain,
  Package,
  Sprout,
  Sun,
  Trees,
  Waves,
  Wheat,
} from 'lucide-react';
import type { ActiveTool, BuildingKind, TerrainType } from '../../types/world';

const TERRAIN_BRUSHES: { terrain: TerrainType; label: string; icon: typeof Sprout }[] = [
  { terrain: 'grassland', label: 'Grass', icon: Sprout },
  { terrain: 'forest', label: 'Forest', icon: Trees },
  { terrain: 'water', label: 'Water', icon: Waves },
  { terrain: 'farmland', label: 'Farm', icon: Wheat },
  { terrain: 'mountain', label: 'Peak', icon: Mountain },
];

const BUILDING_BRUSHES: { kind: BuildingKind; label: string; icon: typeof Home }[] = [
  { kind: 'house', label: 'House', icon: Home },
  { kind: 'storehouse', label: 'Store', icon: Package },
];

export function BuilderToolbar() {
  const activeTool = useWorldStore((s) => s.activeTool);
  const weather = useWorldStore((s) => s.world?.environment.weather ?? 'clear');
  const setActiveTool = useWorldStore((s) => s.setActiveTool);
  const performWorldAction = useWorldStore((s) => s.performWorldAction);

  const isSelected = (tool: ActiveTool) => {
    if (tool.mode !== activeTool.mode) return false;
    if (tool.mode === 'paint_terrain' && activeTool.mode === 'paint_terrain') {
      return tool.terrain === activeTool.terrain;
    }
    if (tool.mode === 'place_building' && activeTool.mode === 'place_building') {
      return tool.buildingKind === activeTool.buildingKind;
    }
    return true;
  };

  return (
    <div className="pointer-events-auto flex flex-col gap-2">
      {/* World Builder Palette */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/70 bg-slate-900/90 p-1.5 backdrop-blur-md shadow-xl">
        <button
          onClick={() => setActiveTool({ mode: 'inspect' })}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
            isSelected({ mode: 'inspect' })
              ? 'bg-sky-500 text-slate-950 font-semibold'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <MousePointer className="h-3.5 w-3.5" />
          Inspect
        </button>

        <div className="h-5 w-px bg-slate-700/80 mx-0.5" />

        {TERRAIN_BRUSHES.map(({ terrain, label, icon: Icon }) => {
          const tool: ActiveTool = { mode: 'paint_terrain', terrain };
          return (
            <button
              key={terrain}
              onClick={() => setActiveTool(tool)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                isSelected(tool)
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}

        <div className="h-5 w-px bg-slate-700/80 mx-0.5" />

        {BUILDING_BRUSHES.map(({ kind, label, icon: Icon }) => {
          const tool: ActiveTool = { mode: 'place_building', buildingKind: kind };
          return (
            <button
              key={kind}
              onClick={() => setActiveTool(tool)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                isSelected(tool)
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {/* World Laboratory Quick Interventions */}
      <div className="flex items-center gap-1.5 self-start rounded-xl border border-slate-700/70 bg-slate-900/90 px-2.5 py-1.5 backdrop-blur-md shadow-xl text-xs">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
          Lab
        </span>
        <button
          onClick={() =>
            void performWorldAction({ action_type: 'trigger_weather', weather: 'clear' })
          }
          className={`flex items-center gap-1 rounded-md px-2 py-1 transition cursor-pointer ${
            weather === 'clear'
              ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Clear
        </button>
        <button
          onClick={() =>
            void performWorldAction({ action_type: 'trigger_weather', weather: 'rain' })
          }
          className={`flex items-center gap-1 rounded-md px-2 py-1 transition cursor-pointer ${
            weather === 'rain'
              ? 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <CloudRain className="h-3.5 w-3.5" />
          Rain
        </button>
        <button
          onClick={() =>
            void performWorldAction({ action_type: 'trigger_weather', weather: 'drought' })
          }
          className={`flex items-center gap-1 rounded-md px-2 py-1 transition cursor-pointer ${
            weather === 'drought'
              ? 'bg-orange-500/20 text-orange-200 border border-orange-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          Drought
        </button>
        <div className="h-4 w-px bg-slate-700" />
        <button
          onClick={() =>
            void performWorldAction({
              action_type: 'add_resource',
              resource_kind: 'food',
              amount: 50,
            })
          }
          className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-1 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
        >
          +50 Food
        </button>
      </div>
    </div>
  );
}
