import { useRef } from 'react';
import {
  CloudRain,
  Download,
  Droplets,
  Flame,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Scroll,
  SkipForward,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Upload,
  Users,
  Wheat,
} from 'lucide-react';
import { useWorldStore } from '../../hooks/useWorldStore';

const SPEEDS = [0.5, 1, 2, 4] as const;

export function TopBar() {
  const world = useWorldStore((s) => s.world);
  const connected = useWorldStore((s) => s.connected);
  const togglePlayPause = useWorldStore((s) => s.togglePlayPause);
  const stepOnce = useWorldStore((s) => s.stepOnce);
  const changeSpeed = useWorldStore((s) => s.changeSpeed);
  const resetWorld = useWorldStore((s) => s.resetWorld);
  const toggleMissionModal = useWorldStore((s) => s.toggleMissionModal);
  const exportWorldJson = useWorldStore((s) => s.exportWorldJson);
  const importWorldJson = useWorldStore((s) => s.importWorldJson);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!world) {
    return (
      <header className="pointer-events-auto relative z-20 flex items-center justify-between border-b border-slate-700/60 bg-slate-900/90 px-4 py-2.5 backdrop-blur-md shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-amber-500 shadow-inner">
            <span className="text-sm font-black tracking-tight text-slate-950">SW</span>
          </div>
          <span className="text-sm font-bold text-slate-200">SYNTHETIC WORLD</span>
        </div>
        <div className="text-xs text-amber-300">Connecting to civilization...</div>
      </header>
    );
  }

  const { environment } = world;
  const PhaseIcon =
    environment.phase === 'dawn'
      ? Sunrise
      : environment.phase === 'day'
        ? Sun
        : environment.phase === 'dusk'
          ? Sunset
          : Moon;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importWorldJson(text);
    e.target.value = '';
  };

  return (
    <header className="pointer-events-auto relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/60 bg-slate-900/90 px-4 py-2.5 backdrop-blur-md shadow-lg">
      {/* Left: Brand & World Title */}
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-amber-500 shadow-inner">
          <span className="text-sm font-black tracking-tight text-slate-950">SW</span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-wide text-slate-100">
              {world.name.toUpperCase()}
            </h1>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/30">
              v0.1
            </span>
            <span
              title={connected ? 'Live WebSocket connected' : 'Reconnecting...'}
              className={`inline-block h-2 w-2 rounded-full ${
                connected ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400 animate-pulse'
              }`}
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>Tick {world.tick}</span>
            <span>·</span>
            <span>Seed {world.seed}</span>
            <span>·</span>
            <span>
              {world.width}×{world.height}
            </span>
          </div>
        </div>
      </div>

      {/* Center: Environment & Economy Stats */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/80 px-2.5 py-1.5 text-xs">
          <PhaseIcon className="h-4 w-4 text-amber-300" />
          <span className="font-semibold text-slate-200">Day {environment.day}</span>
          <span className="capitalize text-slate-400">({environment.phase})</span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/80 px-2.5 py-1.5 text-xs">
          {environment.weather === 'rain' ? (
            <CloudRain className="h-4 w-4 text-sky-400" />
          ) : environment.weather === 'drought' ? (
            <Flame className="h-4 w-4 text-orange-400" />
          ) : (
            <Sun className="h-4 w-4 text-amber-200" />
          )}
          <span className="capitalize text-slate-200">{environment.weather}</span>
          <span className="text-slate-400">{environment.temperature}°C</span>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-slate-700/70 bg-slate-800/80 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-1.5" title="Living Inhabitants">
            <Users className="h-3.5 w-3.5 text-indigo-300" />
            <span className="font-semibold text-slate-100">{world.population}</span>
          </div>
          <div className="h-3.5 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5" title="Total Food (Storehouse + Farms + Carried)">
            <Wheat className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-slate-100">{world.food}</span>
          </div>
          <div className="h-3.5 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5" title="Water Reserves">
            <Droplets className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-semibold text-slate-100">{world.water}</span>
          </div>
          <div className="h-3.5 w-px bg-slate-700" />
          <div className="flex items-center gap-1.5" title="Total Wood">
            <Trees className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-semibold text-slate-100">{world.wood}</span>
          </div>
        </div>
      </div>

      {/* Right: Simulation Controls & JSON Save/Load */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => void togglePlayPause()}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-wide transition cursor-pointer shadow ${
            world.running
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
          }`}
        >
          {world.running ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" />
              PAUSE
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              RUN
            </>
          )}
        </button>

        <button
          onClick={toggleMissionModal}
          title="Open Mission Board"
          className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-gradient-to-r from-amber-500/20 to-emerald-500/20 px-3 py-1.5 text-xs font-bold text-amber-200 hover:from-amber-500/30 hover:to-emerald-500/30 transition cursor-pointer shadow"
        >
          <Scroll className="h-3.5 w-3.5 text-amber-400" />
          Missions
          {world.missions && (
            <span className="rounded-full bg-amber-500/30 px-1.5 text-[10px] text-amber-100">
              {world.missions.filter((m) => m.status === 'completed').length}/
              {world.missions.length}
            </span>
          )}
        </button>

        <button
          onClick={() => void stepOnce()}
          disabled={world.running}
          title="Advance 1 tick"
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
        >
          <SkipForward className="h-3.5 w-3.5" />
          Step
        </button>

        <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800 p-0.5">
          {SPEEDS.map((spd) => (
            <button
              key={spd}
              onClick={() => void changeSpeed(spd)}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                world.speed === spd
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {spd}×
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-slate-700/80" />

        <button
          onClick={() => void exportWorldJson()}
          title="Save world to JSON"
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-sky-300" />
          Save
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          title="Load world from JSON"
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5 text-emerald-300" />
          Load
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />

        <button
          onClick={() => void resetWorld()}
          title="Reset Eden to Tick 0"
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
