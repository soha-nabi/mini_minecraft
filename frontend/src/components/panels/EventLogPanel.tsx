import { ScrollText } from 'lucide-react';
import { useWorldStore } from '../../hooks/useWorldStore';

const EVENT_COLORS: Record<string, string> = {
  world_created: 'bg-emerald-400',
  shelter_built: 'bg-orange-400',
  cooperation: 'bg-pink-400',
  weather_changed: 'bg-sky-400',
  time_changed: 'bg-indigo-400',
  resource_gathered: 'bg-lime-400',
  world_intervention: 'bg-amber-400',
  agent_died: 'bg-rose-500',
};

export function EventLogPanel() {
  const events = useWorldStore((s) => s.world?.events ?? []);
  const reversed = [...events].reverse().slice(0, 60);

  return (
    <div className="pointer-events-auto flex flex-col rounded-xl border border-slate-700/70 bg-slate-900/90 backdrop-blur-md shadow-xl overflow-hidden flex-1 min-h-[180px]">
      <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <ScrollText className="h-3.5 w-3.5 text-amber-300" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Civilization Chronicle
          </h2>
        </div>
        <span className="text-[11px] text-slate-500">{events.length} events</span>
      </div>

      <div className="overflow-y-auto p-2.5 space-y-1.5 flex-1">
        {reversed.length === 0 ? (
          <p className="text-xs text-slate-500 p-2">
            Press RUN to watch Eden unfold...
          </p>
        ) : (
          reversed.map((evt) => (
            <div
              key={evt.id}
              className="flex items-start gap-2 rounded-lg bg-slate-800/50 px-2.5 py-1.5 text-xs"
            >
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                  EVENT_COLORS[evt.event_type] ?? 'bg-slate-400'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-slate-200 leading-snug">{evt.description}</p>
                <span className="text-[10px] text-slate-500">
                  Day {evt.day} · Tick {evt.tick}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
