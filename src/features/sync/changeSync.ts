// Syncs soon after a change the user made on purpose: a manual save, a rename or move, a vault
// switch, a Bin move or restore, an attachment added or removed, or a change to which vaults sync.
// Changes close together share one sync, and a change made during a sync gets its own sync after
// it. These count as the user's own actions, so they sync under "Manual only" too.

import { cloudAccount } from '../../adapters';
import { onLocalChangeToSync } from '../../core/localChangeEvents';
import { dismissNotification, notify, notifyUntilDismissed } from '../notifications';
import { onPathsMoved, vaultStore } from '../vault';
import { onVaultChoicesChangedHere } from './syncPreferences';
import { syncStatus } from './syncStatus';
import { syncNow, waitForRunningSync } from './workspaceSync';

// Long enough that a rename followed by a save, or several files attached at once, sync together.
const CHANGE_SYNC_DELAY_MS = 1500;

let changeSyncTimer: number | null = null;

async function shouldSyncChanges(): Promise<boolean> {
  if (vaultStore.getState().status !== 'ready') return false;
  return Boolean(await cloudAccount.getAccount());
}

async function syncChanges(): Promise<void> {
  changeSyncTimer = null;
  if (!(await shouldSyncChanges())) return;
  await waitForRunningSync();
  const noticeId = notifyUntilDismissed('Syncing changes to Google Drive...');
  try {
    await syncNow('change');
  } finally {
    dismissNotification(noticeId);
  }
  if (syncStatus.get().phase !== 'failed') notify('Changes synced to Google Drive.');
}

function requestChangeSync(): void {
  if (changeSyncTimer !== null) window.clearTimeout(changeSyncTimer);
  changeSyncTimer = window.setTimeout(() => void syncChanges(), CHANGE_SYNC_DELAY_MS);
}

export function followChangesToSync(): () => void {
  const stopFollowingMoves = onPathsMoved(async () => requestChangeSync());
  const stopFollowingChanges = onLocalChangeToSync(requestChangeSync);
  const stopFollowingChoices = onVaultChoicesChangedHere(requestChangeSync);
  return () => {
    stopFollowingMoves();
    stopFollowingChanges();
    stopFollowingChoices();
    if (changeSyncTimer !== null) window.clearTimeout(changeSyncTimer);
    changeSyncTimer = null;
  };
}
