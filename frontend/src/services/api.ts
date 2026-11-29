import type { WorldActionPayload, WorldStateData } from '../types/world';

const DEFAULT_PROD_API = 'https://mini-minecraft-b88v.onrender.com';

const isLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (isLocal ? '/api' : DEFAULT_PROD_API);

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const worldApi = {
  getWorld: (worldId = 'eden-001') =>
    requestJson<WorldStateData>(`/worlds/${worldId}`),

  startWorld: (worldId = 'eden-001') =>
    requestJson<{ world_id: string; running: boolean; speed: number }>(
      `/worlds/${worldId}/start`,
      { method: 'POST' },
    ),

  pauseWorld: (worldId = 'eden-001') =>
    requestJson<{ world_id: string; running: boolean; speed: number }>(
      `/worlds/${worldId}/pause`,
      { method: 'POST' },
    ),

  stepWorld: (worldId = 'eden-001') =>
    requestJson<Record<string, unknown>>(`/worlds/${worldId}/step`, {
      method: 'POST',
    }),

  setSpeed: (worldId = 'eden-001', speed: number) =>
    requestJson<{ world_id: string; running: boolean; speed: number }>(
      `/worlds/${worldId}/speed`,
      {
        method: 'POST',
        body: JSON.stringify({ speed }),
      },
    ),

  resetWorld: (worldId = 'eden-001', seed?: number) =>
    requestJson<WorldStateData>(`/worlds/${worldId}/reset`, {
      method: 'POST',
      body: JSON.stringify(seed !== undefined ? { seed } : {}),
    }),

  applyAction: (worldId = 'eden-001', action: WorldActionPayload) =>
    requestJson<Record<string, unknown>>(`/worlds/${worldId}/actions`, {
      method: 'POST',
      body: JSON.stringify(action),
    }),

  activateMission: (worldId = 'eden-001', missionId: string) =>
    requestJson<{ status: string; mission: Record<string, unknown> }>(
      `/worlds/${worldId}/missions/${missionId}/activate`,
      { method: 'POST' },
    ),

  exportWorld: (worldId = 'eden-001') =>
    requestJson<{ format: string; world: Record<string, unknown> }>(
      `/worlds/${worldId}/export`,
    ),

  importWorld: (worldPayload: Record<string, unknown>) =>
    requestJson<WorldStateData>('/worlds/import', {
      method: 'POST',
      body: JSON.stringify({ world: worldPayload }),
    }),
};
