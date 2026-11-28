import {
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  HeartHandshake,
  Lock,
  Play,
  Scroll,
  Shield,
  Wheat,
  X,
} from 'lucide-react';
import { useWorldStore } from '../../hooks/useWorldStore';
import type { MissionData } from '../../types/world';

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  Civilization: Shield,
  Survival: Wheat,
  Social: HeartHandshake,
  Environment: Flame,
  Experiments: Compass,
};

const DIFFICULTY_COLORS: Record<string, string> = {
  Beginner: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  Intermediate: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  Advanced: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
};

export function MissionBoardModal() {
  const show = useWorldStore((s) => s.showMissionModal);
  const toggleMissionModal = useWorldStore((s) => s.toggleMissionModal);
  const world = useWorldStore((s) => s.world);
  const activateMission = useWorldStore((s) => s.activateMission);

  if (!show || !world) return null;

  const missions: MissionData[] = world.missions ?? [];
  const completedMissions = missions.filter((m) => m.status === 'completed');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="relative flex flex-col w-full max-w-4xl max-h-[88vh] rounded-2xl border border-slate-700/80 bg-slate-900/95 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-emerald-500 text-slate-950 shadow-inner">
              <Scroll className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100">MISSION BOARD</h2>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-500/30">
                  {completedMissions.length} / {missions.length} Completed
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Guide Eden's autonomous settlers through historical challenges and crises.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs">
              <Award className="h-4 w-4 text-amber-400" />
              <span className="font-semibold text-slate-200">Civ Points:</span>
              <span className="font-mono font-bold text-amber-300">
                {world.civilization_points ?? 0}
              </span>
            </div>
            <button
              onClick={toggleMissionModal}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Missions List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {missions.map((mission) => {
            const Icon = CATEGORY_ICONS[mission.category] ?? Shield;
            const isCompleted = mission.status === 'completed';
            const isActive = mission.status === 'active';
            const isLocked = mission.status === 'locked';

            return (
              <div
                key={mission.id}
                className={`relative flex flex-col gap-3 rounded-xl border p-4.5 transition ${
                  isCompleted
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : isActive
                      ? 'border-amber-500/50 bg-slate-800/80 shadow-lg shadow-amber-500/5'
                      : isLocked
                        ? 'border-slate-800 bg-slate-900/40 opacity-60'
                        : 'border-slate-700/80 bg-slate-800/40 hover:border-slate-600'
                }`}
              >
                {/* Header row */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isCompleted
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : isActive
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-100">{mission.title}</h3>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold border ${
                            DIFFICULTY_COLORS[mission.difficulty] ?? 'border-slate-700'
                          }`}
                        >
                          {mission.difficulty}
                        </span>
                        <span className="text-[11px] text-slate-400">· {mission.category}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">{mission.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Reward
                      </div>
                      <div className="text-xs font-bold text-amber-300">
                        +{mission.reward_points} pts
                      </div>
                    </div>

                    {isCompleted ? (
                      <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed
                      </div>
                    ) : isActive ? (
                      <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-300">
                        <Clock className="h-4 w-4 animate-spin" />
                        In Progress
                      </div>
                    ) : isLocked ? (
                      <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-400">
                        <Lock className="h-3.5 w-3.5" />
                        Locked
                      </div>
                    ) : (
                      <button
                        onClick={() => void activateMission(mission.id)}
                        className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition cursor-pointer shadow"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Accept Mission
                      </button>
                    )}
                  </div>
                </div>

                {/* Objectives */}
                <div className="mt-1 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Objectives ({mission.objectives.filter((o) => o.completed).length} /{' '}
                    {mission.objectives.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {mission.objectives.map((obj) => (
                      <div
                        key={obj.id}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                          obj.completed
                            ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200'
                            : 'border-slate-800 bg-slate-900/60 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              obj.completed ? 'bg-emerald-400' : 'bg-slate-600'
                            }`}
                          />
                          <span className="truncate">{obj.description}</span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold shrink-0">
                          {obj.current_value} / {obj.target_value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Badge Award preview */}
                {mission.badge && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    <span>Honorary Badge Award: </span>
                    <strong className="text-amber-200">{mission.badge}</strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
