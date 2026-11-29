import { useEffect, useState } from 'react';
import { SandboxCanvas } from './components/sandbox/SandboxCanvas';
import { SandboxHUD } from './components/sandbox/SandboxHUD';
import { WorldCanvas } from './components/game/WorldCanvas';
import { CameraControls } from './components/game/CameraControls';
import { TopBar } from './components/ui/TopBar';
import { BuilderToolbar } from './components/ui/BuilderToolbar';
import { WelcomeOverlay } from './components/ui/WelcomeOverlay';
import { MissionBoardModal } from './components/ui/MissionBoardModal';
import { InspectorPanel } from './components/panels/InspectorPanel';
import { EventLogPanel } from './components/panels/EventLogPanel';
import { useWorldStore } from './hooks/useWorldStore';
import { useWorldSocket } from './hooks/useWorldSocket';
import { Box, Globe, Loader2 } from 'lucide-react';

export function App() {
  const [mode, setMode] = useState<'3d_survival' | '2d_isometric'>('3d_survival');

  const fetchInitialWorld = useWorldStore((s) => s.fetchInitialWorld);
  const loading = useWorldStore((s) => s.loading);
  const error = useWorldStore((s) => s.error);
  const setError = useWorldStore((s) => s.setError);

  useWorldSocket('eden-001');

  useEffect(() => {
    void fetchInitialWorld('eden-001');
  }, [fetchInitialWorld]);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0e1621] text-slate-100 select-none">
      {/* Mode Switcher Pill */}
      <div className="pointer-events-auto fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-950/90 p-1 shadow-2xl backdrop-blur-md max-w-[96vw]">
        <div className="flex items-center gap-1 pl-2 pr-1.5 border-r border-slate-800 shrink-0">
          <span className="font-mono text-[10px] sm:text-[11px] font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-300 uppercase">
            SOHA
          </span>
        </div>
        <button
          onClick={() => setMode('3d_survival')}
          className={`flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
            mode === '3d_survival'
              ? 'bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>3D Survival<span className="hidden sm:inline"> (Minecraft)</span></span>
        </button>
        <button
          onClick={() => setMode('2d_isometric')}
          className={`flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
            mode === '2d_isometric'
              ? 'bg-sky-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>2D <span className="hidden sm:inline">Isometric </span>Civ</span>
        </button>
      </div>

      {mode === '3d_survival' ? (
        <main className="relative flex-1 overflow-hidden">
          <SandboxCanvas />
          <SandboxHUD />
        </main>
      ) : (
        <>
          <TopBar />
          <main className="relative flex-1 overflow-hidden">
            <WorldCanvas />

            {error && (
              <div className="pointer-events-auto absolute top-4 left-1/2 z-40 -translate-x-1/2 flex items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-950/90 px-4 py-2 text-xs text-rose-200 shadow-lg">
                <span>{error}</span>
                <button
                  onClick={() => setError(null)}
                  className="font-semibold underline hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {loading && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
                <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-medium text-slate-200 shadow-xl">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Connecting to Eden server (waking up if sleeping)...</span>
                </div>
              </div>
            )}

            <aside className="pointer-events-none absolute top-14 sm:top-3 right-3 bottom-3 z-20 hidden md:flex w-80 flex-col gap-3">
              <InspectorPanel />
              <EventLogPanel />
            </aside>

            <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-end gap-3">
              <BuilderToolbar />
              <CameraControls />
            </div>

            <WelcomeOverlay />
            <MissionBoardModal />
          </main>
        </>
      )}
    </div>
  );
}

export default App;
