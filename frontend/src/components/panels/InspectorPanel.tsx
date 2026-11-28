import { Activity, Award, HeartHandshake, Home, MapPin, Sparkles, User, X } from 'lucide-react';
import { useWorldStore } from '../../hooks/useWorldStore';

function NeedBar({
  label,
  value,
  colorClass,
}: {
  label: string;
  value: number;
  colorClass: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono text-slate-200">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function InspectorPanel() {
  const world = useWorldStore((s) => s.world);
  const selectedAgentId = useWorldStore((s) => s.selectedAgentId);
  const selectedTile = useWorldStore((s) => s.selectedTile);
  const selectAgent = useWorldStore((s) => s.selectAgent);
  const selectTile = useWorldStore((s) => s.selectTile);

  if (!world) return null;

  const selectedAgent =
    selectedAgentId !== null
      ? world.agents.find((a) => a.id === selectedAgentId) ?? null
      : null;

  const tileData =
    selectedTile !== null
      ? world.tiles[selectedTile.y]?.[selectedTile.x] ?? null
      : null;

  const tileBuilding =
    tileData?.building_id
      ? world.buildings.find((b) => b.id === tileData.building_id) ?? null
      : null;

  const tileAgents = tileData
    ? world.agents.filter((a) => a.alive && a.x === tileData.x && a.y === tileData.y)
    : [];

  return (
    <div className="pointer-events-auto flex flex-col rounded-xl border border-slate-700/70 bg-slate-900/90 backdrop-blur-md shadow-xl overflow-hidden max-h-[460px]">
      {selectedAgent ? (
        <div className="flex flex-col overflow-y-auto p-3.5 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-slate-100">{selectedAgent.name}</h2>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] capitalize text-emerald-300 border border-emerald-500/30">
                  {selectedAgent.role}
                </span>
                {selectedAgent.schedule_routine && (
                  <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] capitalize text-indigo-300 border border-indigo-500/30">
                    {selectedAgent.schedule_routine.replace('_', ' ')}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Position ({selectedAgent.x}, {selectedAgent.y}) ·{' '}
                {selectedAgent.alive ? 'Alive' : 'Fallen'}
              </p>
            </div>
            <button
              onClick={() => selectAgent(null)}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Current Action */}
          <div className="rounded-lg border border-slate-700/60 bg-slate-800/70 p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <Activity className="h-3.5 w-3.5" />
              <span className="uppercase tracking-wide">
                {selectedAgent.current_action.replace('_', ' ')}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300">{selectedAgent.action_reason}</p>
          </div>

          {/* Vital Needs */}
          <div className="grid grid-cols-2 gap-2.5">
            <NeedBar label="Health" value={selectedAgent.health} colorClass="bg-emerald-400" />
            <NeedBar label="Energy" value={selectedAgent.energy} colorClass="bg-indigo-400" />
            <NeedBar label="Hunger" value={selectedAgent.hunger} colorClass="bg-amber-400" />
            <NeedBar label="Thirst" value={selectedAgent.thirst} colorClass="bg-sky-400" />
          </div>

          {/* Personality Traits (Eden 0.2) */}
          {selectedAgent.traits && (
            <div className="rounded-lg bg-slate-800/60 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Personality Traits</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Industrious:</span>
                  <span className="font-mono">{Math.round(selectedAgent.traits.industriousness * 100)}%</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Sociable:</span>
                  <span className="font-mono">{Math.round(selectedAgent.traits.sociability * 100)}%</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Caution:</span>
                  <span className="font-mono">{Math.round(selectedAgent.traits.caution * 100)}%</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Ambition:</span>
                  <span className="font-mono">{Math.round(selectedAgent.traits.ambition * 100)}%</span>
                </div>
              </div>
            </div>
          )}

          {/* Trade Skills (Eden 0.2) */}
          {selectedAgent.skills && (
            <div className="rounded-lg bg-slate-800/60 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                <Award className="h-3.5 w-3.5" />
                <span>Trade Proficiencies (XP)</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Farming:</span>
                  <span className="font-mono font-bold text-amber-200">{Math.round(selectedAgent.skills.farming)} lvl</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Woodcutting:</span>
                  <span className="font-mono font-bold text-emerald-200">{Math.round(selectedAgent.skills.woodcutting)} lvl</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Building:</span>
                  <span className="font-mono font-bold text-orange-200">{Math.round(selectedAgent.skills.building)} lvl</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Foraging:</span>
                  <span className="font-mono font-bold text-lime-200">{Math.round(selectedAgent.skills.foraging)} lvl</span>
                </div>
              </div>
            </div>
          )}

          {/* Social Relationships (Eden 0.2) */}
          {Object.keys(selectedAgent.relationships).length > 0 && (
            <div className="rounded-lg bg-slate-800/60 p-2.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-pink-300 mb-1">
                <HeartHandshake className="h-3.5 w-3.5" />
                <span>Social Bonds</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(selectedAgent.relationships).map(([targetId, score]) => {
                  const partner = world.agents.find((a) => a.id === Number(targetId));
                  if (!partner) return null;
                  const isPositive = score >= 0;
                  return (
                    <span
                      key={targetId}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium border ${
                        isPositive
                          ? 'bg-pink-500/15 border-pink-500/30 text-pink-200'
                          : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      {partner.name}: {score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2)}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inventory */}
          <div className="flex items-center justify-between rounded-lg bg-slate-800/60 px-2.5 py-2 text-xs">
            <span className="text-slate-400">Carried Supplies</span>
            <div className="flex gap-3 font-mono text-slate-200">
              <span>Food: {selectedAgent.inventory.food ?? 0}</span>
              <span>Wood: {selectedAgent.inventory.wood ?? 0}</span>
            </div>
          </div>

          {/* Home */}
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Home className="h-3.5 w-3.5 text-amber-300" />
            <span>{selectedAgent.home_id ? `Home: ${selectedAgent.home_id}` : 'No personal shelter'}</span>
          </div>

          {/* Memories */}
          {selectedAgent.memory.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Recent Chronicle
              </div>
              <ul className="space-y-1 text-[11px] text-slate-300">
                {[...selectedAgent.memory].reverse().slice(0, 4).map((m, idx) => (
                  <li key={idx} className="truncate rounded bg-slate-800/50 px-2 py-1">
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : tileData ? (
        <div className="flex flex-col overflow-y-auto p-3.5 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-400" />
                <h2 className="text-sm font-bold capitalize text-slate-100">
                  {tileData.terrain}
                  {tileData.road ? ' (Road)' : ''}
                </h2>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Grid ({tileData.x}, {tileData.y}) ·{' '}
                {tileData.terrain === 'water' || tileData.terrain === 'mountain'
                  ? 'Impassable'
                  : 'Passable'}
              </p>
            </div>
            <button
              onClick={() => selectTile(null)}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-800/70 p-2">
              <div className="text-[10px] text-slate-400">Fertility</div>
              <div className="font-semibold text-emerald-300">
                {Math.round(tileData.fertility * 100)}%
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/70 p-2">
              <div className="text-[10px] text-slate-400">Moisture</div>
              <div className="font-semibold text-sky-300">
                {Math.round(tileData.moisture * 100)}%
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/70 p-2">
              <div className="text-[10px] text-slate-400">Elevation</div>
              <div className="font-semibold text-slate-200">{tileData.elevation.toFixed(2)}</div>
            </div>
          </div>

          {Object.keys(tileData.resource).length > 0 && (
            <div className="rounded-lg bg-slate-800/70 p-2.5 text-xs">
              <div className="text-[11px] font-semibold text-slate-400 mb-1">Tile Resources</div>
              <div className="flex gap-3 text-slate-200">
                {Object.entries(tileData.resource).map(([k, v]) => (
                  <span key={k} className="capitalize">
                    {k}: <strong>{v.toFixed(1)}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {tileBuilding && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs">
              <div className="font-semibold capitalize text-amber-200">
                {tileBuilding.kind.replace('_', ' ')} ({tileBuilding.id})
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Durability: {tileBuilding.durability}%
              </div>
            </div>
          )}

          {tileAgents.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1">
                Inhabitants Here
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tileAgents.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => selectAgent(a.id)}
                    className="rounded-md bg-slate-800 px-2 py-1 text-xs text-amber-200 hover:bg-slate-700 cursor-pointer"
                  >
                    {a.name} ({a.role})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Inhabitants ({world.population})
            </h2>
            <span className="text-[11px] text-slate-500">Click to inspect</span>
          </div>
          <div className="overflow-y-auto p-2 space-y-1 max-h-[360px]">
            {world.agents.map((agent) => (
              <button
                key={agent.id}
                onClick={() => selectAgent(agent.id)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-slate-800/80 transition cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      agent.alive ? 'bg-emerald-400' : 'bg-rose-500'
                    }`}
                  />
                  <span className="font-medium text-slate-100 truncate">{agent.name}</span>
                  <span className="text-[10px] text-slate-500 capitalize">{agent.role}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {agent.schedule_routine && (
                    <span className="text-[9px] text-indigo-300/80 capitalize">
                      {agent.schedule_routine.split('_')[0]}
                    </span>
                  )}
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 capitalize">
                    {agent.current_action.replace('_', ' ')}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
