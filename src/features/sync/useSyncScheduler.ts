// When the workspace syncs: once when the app opens (if already signed in), every hour to every day
// as chosen in settings, soon after the user saves, renames, moves, or attaches (changeSync.ts), before
// the window closes, and whenever Sync now is pressed in settings. With "Manual only" only the timed
// syncs and the syncs at opening and closing stop.

import { useEffect, useRef } from 'react';
import { cloudAccount, platformShell } from '../../adapters';
import { notify } from '../notifications';
import { registerCloseTask } from '../unsaved-guard';
import { useVaultStatus } from '../vault';
import { followChangesToSync } from './changeSync';
import { useCloudAccount } from './cloudAccountStore';
import { isAutomaticSync, syncFrequency, SYNC_INTERVAL_MS } from './syncPreferences';
import { clearInterruptedSync, syncStatus } from './syncStatus';
import { syncNow } from './workspaceSync';

const DUE_CHECK_INTERVAL_MS = 60 * 1000;
const CLOSING_SYNC_TIMEOUT_MS = 30 * 1000;
// Without a previous sync, the interval counts from when the app opened, so signing in and choosing
// "Later" does not start a sync a minute after.
const sessionStartedAt = Date.now();

function isSyncDue(): boolean {
  const frequency = syncFrequency.get();
  if (!isAutomaticSync(frequency)) return false;
  const lastSyncedAt = syncStatus.get().lastSyncedAt ?? sessionStartedAt;
  return Date.now() - lastSyncedAt >= SYNC_INTERVAL_MS[frequency];
}

async function syncBeforeClosing(): Promise<void> {
  if (!isAutomaticSync(syncFrequency.get()) || !(await cloudAccount.getAccount())) return;
  notify('Syncing before closing...');
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, CLOSING_SYNC_TIMEOUT_MS));
  await Promise.race([syncNow('automatic'), timeout]);
}

// Only an account that was signed in when the app opened syncs at startup.
function useStartupSync(isVaultReady: boolean): void {
  const hasCheckedRef = useRef(false);
  useEffect(() => {
    if (!isVaultReady || hasCheckedRef.current) return;
    hasCheckedRef.current = true;
    clearInterruptedSync();
    if (isAutomaticSync(syncFrequency.get())) void syncNow('automatic');
  }, [isVaultReady]);
}

export function useSyncScheduler(): void {
  const account = useCloudAccount();
  const frequency = syncFrequency.use();
  const isVaultReady = useVaultStatus() === 'ready';
  const isAutomatic = Boolean(account) && isAutomaticSync(frequency) && isVaultReady;
  useStartupSync(isVaultReady);

  useEffect(() => {
    if (!isAutomatic) return;
    const timer = window.setInterval(() => isSyncDue() && void syncNow('automatic'), DUE_CHECK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isAutomatic]);

  useEffect(() => {
    platformShell.setHasCloseTasks(isAutomatic);
  }, [isAutomatic]);

  useEffect(() => registerCloseTask(syncBeforeClosing), []);
  useEffect(() => followChangesToSync(), []);
  useEffect(() => platformShell.onWorkspaceSyncRequested(() => void syncNow('manual')), []);
}
