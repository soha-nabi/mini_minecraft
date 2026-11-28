import { Compass, Minus, Plus } from 'lucide-react';
import { useWorldStore } from '../../hooks/useWorldStore';

export function CameraControls() {
  const triggerCamera = useWorldStore((s) => s.triggerCamera);

  return (
    <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/90 p-1.5 backdrop-blur-md shadow-xl">
      <button
        onClick={() => triggerCamera('zoomIn')}
        title="Zoom in"
        className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        onClick={() => triggerCamera('zoomOut')}
        title="Zoom out"
        className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
      >
        <Minus className="h-4 w-4" />
      </button>
      <button
        onClick={() => triggerCamera('center')}
        title="Center on Eden"
        className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
      >
        <Compass className="h-4 w-4 text-amber-300" />
        Center
      </button>
    </div>
  );
}
