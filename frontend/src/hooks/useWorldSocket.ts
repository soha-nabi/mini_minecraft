import { useEffect } from 'react';
import { useWorldStore } from '../hooks/useWorldStore';
import type { WorldStateData } from '../types/world';

export function useWorldSocket(worldId = 'eden-001'): void {
  const setWorldSnapshot = useWorldStore((s) => s.setWorldSnapshot);
  const applyTickUpdate = useWorldStore((s) => s.applyTickUpdate);
  const setStatus = useWorldStore((s) => s.setStatus);
  const setConnected = useWorldStore((s) => s.setConnected);
  const setError = useWorldStore((s) => s.setError);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connect = () => {
      // Connect directly to backend port 8000 on localhost, or fall back to proxy
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const wsUrl = isLocal
        ? `ws://127.0.0.1:8000/ws/worlds/${worldId}`
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/worlds/${worldId}`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        if (!disposed) {
          setConnected(true);
          setError(null);
        }
      };

      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(event.data as string) as Record<string, unknown>;
          if (msg.type === 'world_snapshot') {
            setWorldSnapshot(msg as unknown as WorldStateData);
          } else if (msg.type === 'world_update' || msg.type === 'world_action') {
            applyTickUpdate(msg as Parameters<typeof applyTickUpdate>[0]);
          } else if (msg.type === 'simulation_status') {
            setStatus(Boolean(msg.running), Number(msg.speed ?? 1));
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        setConnected(false);
        reconnectTimer = window.setTimeout(connect, 1800);
      };

      ws.onerror = () => {
        if (!disposed) {
          setConnected(false);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [worldId, setWorldSnapshot, applyTickUpdate, setStatus, setConnected, setError]);
}
