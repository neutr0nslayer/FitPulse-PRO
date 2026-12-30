import { GoalTarget, UserExtras, WeightRecord } from '../types/health';
import { User, UserSettingsPayload } from '../types/auth';
import { api } from './api';

const QUEUE_KEY = 'fitpulse_sync_queue_v1';
const CACHED_USER_KEY = 'fitpulse_cached_user_v1';
const LAST_SYNC_KEY = 'fitpulse_last_sync_v1';

export type SyncOp =
  | { id: string; userId: string; type: 'ADD_RECORD'; payload: WeightRecord; createdAt: number }
  | { id: string; userId: string; type: 'DELETE_RECORD'; payload: { id: string }; createdAt: number }
  | { id: string; userId: string; type: 'IMPORT_RECORDS'; payload: WeightRecord[]; createdAt: number }
  | { id: string; userId: string; type: 'UPDATE_GOAL'; payload: GoalTarget; createdAt: number }
  | { id: string; userId: string; type: 'UPDATE_SETTINGS'; payload: UserSettingsPayload; createdAt: number }
  | { id: string; userId: string; type: 'UPDATE_EXTRAS'; payload: UserExtras; createdAt: number };

export function saveCachedUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(CACHED_USER_KEY);
    }
  } catch (e) {
    console.error('Failed to cache user profile', e);
  }
}

export function loadCachedUser(): User | null {
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function getLastSyncTime(): string | null {
  return localStorage.getItem(LAST_SYNC_KEY);
}

export function setLastSyncTime(iso: string): void {
  try {
    localStorage.setItem(LAST_SYNC_KEY, iso);
  } catch {
    // ignore storage quota errors
  }
}

export function loadSyncQueue(): SyncOp[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSyncQueue(queue: SyncOp[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error('Failed to persist sync queue', e);
  }
}

export function getPendingSyncCount(userId?: string): number {
  const q = loadSyncQueue();
  if (!userId) return q.length;
  return q.filter((op) => op.userId === userId).length;
}

export function enqueueSyncOp(
  op: Omit<SyncOp, 'id' | 'createdAt'>
): number {
  const queue = loadSyncQueue();
  const newOp = {
    ...op,
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  } as SyncOp;

  let nextQueue = [...queue];

  // Smart coalescing
  if (newOp.type === 'DELETE_RECORD') {
    const addIdx = nextQueue.findIndex(
      (q) => q.userId === newOp.userId && q.type === 'ADD_RECORD' && q.payload.id === newOp.payload.id
    );
    if (addIdx !== -1) {
      // Record was added offline and deleted before ever syncing -> cancel both
      nextQueue.splice(addIdx, 1);
      saveSyncQueue(nextQueue);
      return nextQueue.filter((q) => q.userId === newOp.userId).length;
    }
  } else if (newOp.type === 'UPDATE_GOAL') {
    nextQueue = nextQueue.filter((q) => !(q.userId === newOp.userId && q.type === 'UPDATE_GOAL'));
  } else if (newOp.type === 'UPDATE_EXTRAS') {
    nextQueue = nextQueue.filter((q) => !(q.userId === newOp.userId && q.type === 'UPDATE_EXTRAS'));
  } else if (newOp.type === 'UPDATE_SETTINGS') {
    const existingIdx = nextQueue.findIndex(
      (q) => q.userId === newOp.userId && q.type === 'UPDATE_SETTINGS'
    );
    if (existingIdx !== -1 && nextQueue[existingIdx].type === 'UPDATE_SETTINGS') {
      nextQueue[existingIdx] = {
        ...nextQueue[existingIdx],
        payload: { ...nextQueue[existingIdx].payload, ...newOp.payload },
        createdAt: Date.now(),
      } as SyncOp;
      saveSyncQueue(nextQueue);
      requestBackgroundSync();
      return nextQueue.filter((q) => q.userId === newOp.userId).length;
    }
  }

  nextQueue.push(newOp);
  saveSyncQueue(nextQueue);
  requestBackgroundSync();
  return nextQueue.filter((q) => q.userId === newOp.userId).length;
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (err instanceof TypeError) return true; // fetch() network failure
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('offline')
  );
}

let isFlushing = false;

export async function flushSyncQueue(userId: string): Promise<{
  synced: number;
  remaining: number;
  hadError: boolean;
}> {
  if (isFlushing || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { synced: 0, remaining: getPendingSyncCount(userId), hadError: false };
  }

  isFlushing = true;
  let synced = 0;
  let hadError = false;

  try {
    const queue = loadSyncQueue();
    const userOps = queue.filter((op) => op.userId === userId);
    const otherOps = queue.filter((op) => op.userId !== userId);
    const remainingUserOps: SyncOp[] = [];

    for (let i = 0; i < userOps.length; i++) {
      const op = userOps[i];
      try {
        if (op.type === 'ADD_RECORD') {
          await api.addRecord(op.payload);
        } else if (op.type === 'DELETE_RECORD') {
          await api.deleteRecord(op.payload.id);
        } else if (op.type === 'IMPORT_RECORDS') {
          await api.importRecords(op.payload);
        } else if (op.type === 'UPDATE_GOAL') {
          await api.updateGoal(op.payload);
        } else if (op.type === 'UPDATE_SETTINGS') {
          await api.updateSettings(op.payload);
        } else if (op.type === 'UPDATE_EXTRAS') {
          await api.updateExtras(op.payload);
        }
        synced++;
      } catch (err) {
        hadError = true;
        if (isLikelyNetworkError(err)) {
          // Keep this and all subsequent ops queued for later
          remainingUserOps.push(...userOps.slice(i));
          break;
        }
        // Non-network server error (e.g. validation/404): drop op so queue doesn't jam forever
        console.warn('Dropping failed sync op:', op.type, err);
      }
    }

    saveSyncQueue([...otherOps, ...remainingUserOps]);
    if (synced > 0) {
      setLastSyncTime(new Date().toISOString());
    }
    return { synced, remaining: remainingUserOps.length, hadError };
  } finally {
    isFlushing = false;
  }
}

export function requestBackgroundSync(): void {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => {
        const syncManager = (reg as unknown as { sync?: { register: (tag: string) => Promise<void> } }).sync;
        if (syncManager) {
          return syncManager.register('fitpulse-sync');
        }
      })
      .catch(() => {
        // Background Sync API not supported on this browser; online event handles sync
      });
  }
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  // In Vite dev mode, unregister any previously installed SW so HMR & fresh modules always load
  if (import.meta.env.DEV) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    }).catch(() => undefined);
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => undefined);
    }
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}
