import { Play, Sparkles, X } from 'lucide-react';
import { useWorldStore } from '../../hooks/useWorldStore';

export function WelcomeOverlay() {
  const showWelcomeBanner = useWorldStore((s) => s.showWelcomeBanner);
  const world = useWorldStore((s) => s.world);
  const togglePlayPause = useWorldStore((s) => s.togglePlayPause);
  const dismissWelcomeBanner = useWorldStore((s) => s.dismissWelcomeBanner);

  if (!showWelcomeBanner || !world || world.running || world.tick > 0) return null;

  return (
    <div className="pointer-events-auto absolute bottom-20 left-1/2 z-30 w-[92%] max-w-lg -translate-x-1/2 rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-4 backdrop-blur-lg shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Welcome to Eden · Milestone 01
            </h2>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              A 32×32 autonomous settlement with 20 inhabitants, river, forests, farms, and a
              deterministic utility simulation.
            </p>
          </div>
        </div>
        <button
          onClick={dismissWelcomeBanner}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-400">
          Drag map to pan · Scroll to zoom · Click any villager
        </span>
        <button
          onClick={() => void togglePlayPause()}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition cursor-pointer shadow"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Press RUN
        </button>
      </div>
    </div>
  );
}
