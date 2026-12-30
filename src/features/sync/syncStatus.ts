// The state of sync shown in settings and used to time auto-sync: whether a sync is running, when
// the last one finished, and what went wrong if it failed. Shared between windows.

import { isRecord } from '../../core/guards';
import { createStoredValue, parseJson } from './storedValue';

export type SyncPhase = 'idle' | 'syncing' | 'failed';

export interface SyncStatus {
  phase: SyncPhase;
  lastSyncedAt: number | null;
  message: string | null;
}

const IDLE_STATUS: SyncStatus = { phase: 'idle', lastSyncedAt: null, message: null };

function parseStatus(storedText: string | null): SyncStatus {
  const value = parseJson(storedText);
  if (!isRecord(value)) return IDLE_STATUS;
  const phase: SyncPhase = value.phase === 'syncing' || value.phase === 'failed' ? value.phase : 'idle';
  return {
    phase,
    lastSyncedAt: typeof value.lastSyncedAt === 'number' ? value.lastSyncedAt : null,
    message: typeof value.message === 'string' ? value.message : null,
  };
}

export const syncStatus = createStoredValue('sync-status', parseStatus);

export function updateSyncStatus(change: Partial<SyncStatus>): void {
  syncStatus.set({ ...syncStatus.get(), ...change });
}

// A sync cut off when the app quit would otherwise read as running forever.
export function clearInterruptedSync(): void {
  if (syncStatus.get().phase === 'syncing') updateSyncStatus({ phase: 'idle' });
}
