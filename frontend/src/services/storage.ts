import type { FullWorldSaveData, SavedWorldMetadata } from '../types/sandbox';

const DB_NAME = 'SyntheticWorldDB';
const DB_VERSION = 1;
const STORE_WORLDS = 'worlds';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_WORLDS)) {
        db.createObjectStore(STORE_WORLDS, { keyPath: 'metadata.id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const WorldStorage = {
  async saveWorld(saveData: FullWorldSaveData): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORLDS, 'readwrite');
      const store = tx.objectStore(STORE_WORLDS);
      const req = store.put(saveData);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  async loadWorld(id: string): Promise<FullWorldSaveData | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORLDS, 'readonly');
      const store = tx.objectStore(STORE_WORLDS);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  },

  async listWorlds(): Promise<SavedWorldMetadata[]> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORLDS, 'readonly');
      const store = tx.objectStore(STORE_WORLDS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list: FullWorldSaveData[] = req.result ?? [];
        resolve(list.map((w) => w.metadata).sort((a, b) => b.lastPlayed - a.lastPlayed));
      };
      req.onerror = () => reject(req.error);
    });
  },

  async deleteWorld(id: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_WORLDS, 'readwrite');
      const store = tx.objectStore(STORE_WORLDS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },
};
