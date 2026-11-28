import { useState, useEffect } from 'react';
import {
  Apple,
  Axe,
  Box,
  Check,
  Disc,
  Droplets,
  Flame,
  Hammer,
  Heart,
  Home,
  Loader2,
  Pickaxe,
  Plus,
  Save,
  Scroll,
  Shield,
  Sparkles,
  Sprout,
  Sword,
  Trash2,
  Trees,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { CRAFTING_RECIPES, useSandboxStore } from '../../hooks/useSandboxStore';
import { SohaLogo } from '../ui/SohaLogo';
import type { ItemType } from '../../types/sandbox';

export function SandboxHUD() {
  const stats = useSandboxStore((s) => s.stats);
  const dayTime = useSandboxStore((s) => s.dayTime);
  const dayCount = useSandboxStore((s) => s.dayCount);
  const isInShelter = useSandboxStore((s) => s.isInShelter);
  const inventory = useSandboxStore((s) => s.inventory);
  const selectedHotbarIndex = useSandboxStore((s) => s.selectedHotbarIndex);
  const setSelectedHotbarIndex = useSandboxStore((s) => s.setSelectedHotbarIndex);
  const notification = useSandboxStore((s) => s.notification);
  const civScore = useSandboxStore((s) => s.civilizationScore);

  const isInventoryOpen = useSandboxStore((s) => s.isInventoryOpen);
  const toggleInventory = useSandboxStore((s) => s.toggleInventory);
  const isCraftingOpen = useSandboxStore((s) => s.isCraftingOpen);
  const toggleCrafting = useSandboxStore((s) => s.toggleCrafting);
  const isMissionOpen = useSandboxStore((s) => s.isMissionOpen);
  const toggleMissions = useSandboxStore((s) => s.toggleMissions);
  const isWorldManagerOpen = useSandboxStore((s) => s.isWorldManagerOpen);
  const toggleWorldManager = useSandboxStore((s) => s.toggleWorldManager);
  const isSaving = useSandboxStore((s) => s.isSaving);
  const currentWorldName = useSandboxStore((s) => s.currentWorldName);
  const savedWorldsList = useSandboxStore((s) => s.savedWorldsList);
  const saveCurrentWorld = useSandboxStore((s) => s.saveCurrentWorld);
  const loadWorldById = useSandboxStore((s) => s.loadWorldById);
  const createNewWorld = useSandboxStore((s) => s.createNewWorld);
  const deleteWorldById = useSandboxStore((s) => s.deleteWorldById);
  const refreshSavedWorlds = useSandboxStore((s) => s.refreshSavedWorlds);
  const respawnPlayer = useSandboxStore((s) => s.respawnPlayer);
  const consumeFood = useSandboxStore((s) => s.consumeFood);

  const missions = useSandboxStore((s) => s.missions);
  const activeDialogue = useSandboxStore((s) => s.activeDialogue);
  const setDialogue = useSandboxStore((s) => s.setDialogue);
  const craftItem = useSandboxStore((s) => s.craftItem);
  const giveGift = useSandboxStore((s) => s.giveGiftToInhabitant);

  const [newWorldName, setNewWorldName] = useState('');

  useEffect(() => {
    void refreshSavedWorlds();
  }, [refreshSavedWorlds]);

  const hotbarSlots = inventory.slice(0, 9);
  const storageSlots = inventory.slice(9, 27);
  const selectedItem = inventory[selectedHotbarIndex];

  const isFoodItem = (type?: ItemType) => {
    return type === 'apple' || type === 'bread' || type === 'raw_meat' || type === 'cooked_meat';
  };

  const getItemIcon = (type: ItemType) => {
    switch (type) {
      case 'wood_log':
      case 'wood':
        return Trees;
      case 'wood_plank':
      case 'wooden_wall':
      case 'roof_thatch':
      case 'door_wood':
        return Home;
      case 'stick':
      case 'wooden_axe':
      case 'stone_axe':
      case 'iron_axe':
        return Axe;
      case 'wooden_pickaxe':
      case 'stone_pickaxe':
      case 'iron_pickaxe':
        return Pickaxe;
      case 'wooden_sword':
      case 'stone_sword':
      case 'iron_sword':
        return Sword;
      case 'wooden_hoe':
        return Wrench;
      case 'apple':
        return Apple;
      case 'bread':
      case 'raw_meat':
      case 'cooked_meat':
        return Utensils;
      case 'crafting_table':
        return Hammer;
      case 'furnace':
        return Flame;
      case 'torch':
        return Flame;
      case 'wheat_seeds':
      case 'wheat':
      case 'wheat_crop_0':
      case 'wheat_crop_1':
      case 'wheat_crop_2':
      case 'farmland':
        return Sprout;
      case 'coal':
      case 'coal_ore':
      case 'iron_ore':
      case 'iron_ingot':
      case 'stone':
        return Sparkles;
      case 'water':
        return Droplets;
      case 'glass':
        return Disc;
      default:
        return Box;
    }
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 font-sans select-none">
      {/* Top Bar: Survival Island & Quest tracker button */}
      <div className="flex items-start justify-between">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-2.5 backdrop-blur-md shadow-2xl">
          <SohaLogo size="md" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold text-white tracking-wide uppercase">{currentWorldName}</h1>
              <span className="rounded bg-gradient-to-r from-amber-500/20 to-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-300 border border-amber-500/30 tracking-wider">
                SOHA · 3D
              </span>
              {isInShelter && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <Shield className="h-3 w-3" /> Sheltered
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>Day {dayCount}</span>
              <span>·</span>
              <span>Time: {Math.floor(dayTime * 24)}:00</span>
              <span>·</span>
              <span className="text-amber-300 font-semibold">{civScore} Pts</span>
            </div>
          </div>
        </div>

        {/* Action shortcuts */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => void saveCurrentWorld()}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-slate-900/90 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-slate-800 transition shadow cursor-pointer"
            title="Save World to IndexedDB"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin text-emerald-400" /> : <Save className="h-4 w-4" />}
            Save
          </button>
          <button
            onClick={toggleWorldManager}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800 transition shadow cursor-pointer"
          >
            Worlds
          </button>
          <button
            onClick={toggleMissions}
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-slate-800 transition shadow cursor-pointer"
          >
            <Scroll className="h-4 w-4 text-amber-400" />
            Quests ({missions.filter((m) => m.completed).length}/{missions.length})
          </button>
          <button
            onClick={toggleCrafting}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-slate-800 transition shadow cursor-pointer"
          >
            <Wrench className="h-4 w-4" />
            Crafting [C]
          </button>
          <button
            onClick={toggleInventory}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-sky-300 hover:bg-slate-800 transition shadow cursor-pointer"
          >
            <Box className="h-4 w-4" />
            Backpack [I]
          </button>
        </div>
      </div>

      {/* Center crosshair */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="h-3 w-0.5 bg-white/80" />
        <div className="h-0.5 w-3 -mt-[7px] -ml-[5px] bg-white/80" />
      </div>

      {/* Toast Notification */}
      {notification && (
        <div className="pointer-events-auto absolute top-20 left-1/2 -translate-x-1/2 rounded-xl border border-emerald-500/40 bg-slate-950/90 px-4 py-2 text-xs font-bold text-emerald-200 backdrop-blur-md shadow-2xl animate-bounce">
          {notification}
        </div>
      )}

      {/* Death Screen Modal */}
      {stats.isDead && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-rose-950/90 backdrop-blur-md p-6 text-center">
          <h1 className="text-5xl font-black text-rose-500 tracking-wider mb-2 drop-shadow-lg">YOU DIED</h1>
          <p className="text-slate-300 text-sm max-w-sm mb-6 leading-relaxed">
            The hostile wilderness claimed your life. Construct shelter, place torches, and keep weapons ready before nightfall!
          </p>
          <button
            onClick={respawnPlayer}
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 px-6 py-3 font-extrabold text-slate-950 shadow-2xl hover:scale-105 transition cursor-pointer"
          >
            Respawn at Island Camp
          </button>
        </div>
      )}

      {/* Bottom Container: Survival Bars + Minecraft Hotbar */}
      <div className="pointer-events-auto flex flex-col items-center gap-2.5 pb-2">
        {/* Status Indicators (Hearts / Hunger / Thirst) */}
        <div className="flex items-center gap-6 rounded-xl border border-slate-700/60 bg-slate-950/85 px-4 py-1.5 backdrop-blur-md text-xs shadow-xl">
          <div className="flex items-center gap-1.5" title="Player Health">
            <Heart className="h-4 w-4 text-rose-500 fill-rose-500 animate-pulse" />
            <span className="font-mono font-bold text-rose-200">{Math.round(stats.health)}%</span>
          </div>
          <div className="h-3.5 w-px bg-slate-800" />
          <div className="flex items-center gap-1.5" title="Player Hunger">
            <Utensils className="h-4 w-4 text-amber-500" />
            <span className="font-mono font-bold text-amber-200">{Math.round(stats.hunger)}%</span>
          </div>
          <div className="h-3.5 w-px bg-slate-800" />
          <div className="flex items-center gap-1.5" title="Hydration">
            <Droplets className="h-4 w-4 text-sky-400" />
            <span className="font-mono font-bold text-sky-200">{Math.round(stats.thirst)}%</span>
          </div>
          {isFoodItem(selectedItem?.type) && (
            <>
              <div className="h-3.5 w-px bg-slate-800" />
              <button
                onClick={() => consumeFood(selectedHotbarIndex)}
                className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 cursor-pointer"
              >
                Eat [F]
              </button>
            </>
          )}
        </div>

        {/* Minecraft Style 9-Slot Hotbar */}
        <div className="flex items-center gap-1.5 rounded-2xl border-2 border-slate-700/80 bg-slate-900/95 p-1.5 backdrop-blur-md shadow-2xl">
          {hotbarSlots.map((slot, idx) => {
            const isSelected = selectedHotbarIndex === idx;
            const Icon = slot ? getItemIcon(slot.type) : null;
            const hasDurability = slot && slot.durability !== undefined && slot.maxDurability !== undefined;
            const duraRatio = hasDurability ? (slot.durability! / slot.maxDurability!) : 1;

            return (
              <button
                key={idx}
                onClick={() => setSelectedHotbarIndex(idx)}
                className={`relative flex h-14 w-14 items-center justify-center rounded-xl border-2 transition cursor-pointer ${
                  isSelected
                    ? 'border-amber-400 bg-amber-400/20 scale-105 shadow-[0_0_12px_#f59e0b]'
                    : 'border-slate-800 bg-slate-800/60 hover:border-slate-600'
                }`}
              >
                <span className="absolute top-1 left-1.5 text-[10px] font-mono font-bold text-slate-400">
                  {idx + 1}
                </span>

                {slot && Icon && (
                  <div className="flex flex-col items-center">
                    <Icon className="h-6 w-6 text-slate-200" />
                    {slot.count > 1 && (
                      <span className="absolute bottom-1 right-1.5 font-mono text-xs font-black text-amber-300 drop-shadow">
                        {slot.count}
                      </span>
                    )}
                  </div>
                )}

                {/* Durability mini-bar */}
                {hasDurability && (
                  <div className="absolute bottom-1 left-1.5 right-1.5 h-1 rounded-full bg-slate-950 overflow-hidden border border-slate-700">
                    <div
                      className={`h-full transition-all ${
                        duraRatio > 0.5 ? 'bg-emerald-400' : duraRatio > 0.2 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, duraRatio * 100))}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="text-[11px] text-slate-400">
          WASD Move · Space Jump · Left-Click Mine/Attack · Right-Click Place/Use · R Rotate · F Eat · E Drink
        </div>
      </div>

      {/* Crafting Modal */}
      {isCraftingOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="flex flex-col w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-bold text-white">CRAFTING BENCH</h2>
              </div>
              <button onClick={toggleCrafting} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
              {CRAFTING_RECIPES.map((recipe) => (
                <div
                  key={recipe.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-800/50 p-3 space-y-2"
                >
                  <div>
                    <h3 className="text-sm font-bold text-white">{recipe.name}</h3>
                    <p className="text-xs text-slate-400">{recipe.description}</p>
                    <div className="flex flex-wrap gap-2 text-[11px] text-amber-300 mt-2 font-mono">
                      {recipe.ingredients.map((ing, i) => (
                        <span key={i} className="rounded bg-slate-900 px-1.5 py-0.5">
                          {ing.count}x {ing.type}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => craftItem(recipe)}
                    className="self-end rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
                  >
                    Craft x{recipe.resultCount}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Backpack Inventory Modal */}
      {isInventoryOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="flex flex-col w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Box className="h-5 w-5 text-sky-400" />
                <h2 className="text-base font-bold text-white">PLAYER BACKPACK</h2>
              </div>
              <button onClick={toggleInventory} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {storageSlots.map((slot, idx) => {
                const Icon = slot ? getItemIcon(slot.type) : null;
                return (
                  <div
                    key={idx}
                    className="relative flex h-14 w-14 items-center justify-center rounded-xl border border-slate-800 bg-slate-800/40"
                  >
                    {slot && Icon && (
                      <div className="flex flex-col items-center">
                        <Icon className="h-6 w-6 text-slate-200" />
                        <span className="absolute bottom-1 right-1.5 font-mono text-xs font-bold text-amber-300">
                          {slot.count}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quest Missions Modal */}
      {isMissionOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="flex flex-col w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Scroll className="h-5 w-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">SURVIVAL MISSIONS</h2>
              </div>
              <button onClick={toggleMissions} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {missions.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3 flex items-center justify-between transition ${
                    m.completed
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : m.unlocked
                      ? 'border-slate-800 bg-slate-800/40'
                      : 'border-slate-800/40 bg-slate-950/40 opacity-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{m.title}</h3>
                      {m.completed && <Check className="h-4 w-4 text-emerald-400" />}
                    </div>
                    <p className="text-xs text-slate-400">{m.description}</p>
                    <div className="mt-1 font-mono text-xs text-amber-300">
                      Progress: {m.currentCount} / {m.targetCount}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-xs text-emerald-400">+{m.rewardPoints} Pts</span>
                    <div className="text-[10px] text-slate-500">
                      {m.completed ? 'COMPLETED' : m.unlocked ? 'IN PROGRESS' : 'LOCKED'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* World Manager Modal */}
      {isWorldManagerOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="flex flex-col w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Save className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-bold text-white">WORLD MANAGER</h2>
              </div>
              <button onClick={toggleWorldManager} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Create new world section */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New World Name..."
                value={newWorldName}
                onChange={(e) => setNewWorldName(e.target.value)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => {
                  if (newWorldName.trim()) {
                    void createNewWorld(newWorldName.trim());
                    setNewWorldName('');
                  }
                }}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Create
              </button>
            </div>

            {/* Saved worlds list */}
            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {savedWorldsList.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">
                  No saved worlds found. Click "Save" above to preserve current island!
                </div>
              ) : (
                savedWorldsList.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/40 p-3"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-white">{w.name}</h4>
                      <p className="text-[11px] text-slate-400">
                        Day {w.dayCount} · Score: {w.score} Pts · {new Date(w.lastPlayed).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => void loadWorldById(w.id)}
                        className="rounded-lg bg-sky-500/20 border border-sky-500/40 px-3 py-1 text-xs font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => void deleteWorldById(w.id)}
                        className="rounded-lg bg-rose-500/20 border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                        title="Delete World"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Inhabitant Dialogue & Trade Popup */}
      {activeDialogue && (
        <div className="pointer-events-auto fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-md rounded-2xl border-2 border-emerald-500/40 bg-slate-950/95 p-4 backdrop-blur-md shadow-2xl">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-bold text-emerald-300">
                {activeDialogue.inhabitant.name} ({activeDialogue.inhabitant.role})
              </h3>
              <p className="text-xs text-slate-400">
                Mood: {activeDialogue.inhabitant.mood} · Trust: {activeDialogue.inhabitant.relationship}%
              </p>
            </div>
            <button onClick={() => setDialogue(null)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-200 leading-relaxed italic">
            "{activeDialogue.text}"
          </p>

          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              onClick={() => giveGift(activeDialogue.inhabitant.id, 'apple')}
              className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
            >
              Give Apple (+Trust)
            </button>
            <button
              onClick={() => setDialogue(null)}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SOHA Game Signature Badge */}
      <div className="pointer-events-none fixed bottom-3 right-4 z-20 flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/85 px-3 py-1 shadow-2xl backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
        <span className="font-mono text-xs font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-emerald-400 to-sky-400 uppercase">
          SOHA
        </span>
        <span className="text-[10px] font-bold text-slate-400 tracking-wider">MINI MINECRAFT</span>
      </div>
    </div>
  );
}
