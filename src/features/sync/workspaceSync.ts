// Runs a sync from the workspace window, which owns the vaults and open pages: saves pending edits
// first, runs the sync engine, then brings the app up to date (vault list, page titles, open tabs
// whose files changed or moved, the links index) and reports conflicts and failures. One sync at a time.

import { cloudAccount, fileSystem } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { isSamePath } from '../../core/paths';
import { runSync, type SyncContext, type SyncRunResult } from '../../sync';
import { moveSyncedFilesToBin } from '../bin';
import { reloadTab, remapTabPaths, tabsStore } from '../document';
import { autosaveTabs } from '../editor';
import { notify } from '../notifications';
import { createVaultForSync, emitVaultContentChanged, openFallbackVault, refreshVaultList, vaultStore } from '../vault';
import { applySyncedVaultChoices, knownVaultNames, stoppedVaultNames, vaultChoices } from './syncPreferences';
import { updateSyncStatus } from './syncStatus';

// 'change' is a sync started by an edit the user made (see changeSync.ts).
export type SyncTrigger = 'manual' | 'automatic' | 'change';

let runningSync: Promise<void> | null = null;

function registryEntryFor(rootPath: string): VaultRegistryEntry {
  const vault = vaultStore.getState().vaults.find((entry) => isSamePath(entry.rootPath, rootPath));
  if (!vault) throw new Error('A vault changed while syncing. Sync again.');
  return vault;
}

async function createContext(): Promise<SyncContext> {
  return {
    fileSystem,
    cloud: cloudAccount,
    deviceName: await cloudAccount.getDeviceName(),
    now: new Date(),
    isFileBusy: (filePath) => tabsStore.getState().tabs.some((tab) => tab.hasUnsavedChanges && isSamePath(tab.filePath, filePath)),
    moveFilesToBin: (vault, relativePaths) => moveSyncedFilesToBin(registryEntryFor(vault.rootPath), relativePaths),
    createLocalVault: async (name) => createVaultForSync(name),
  };
}

function reloadChangedTabs(writtenPaths: string[]): void {
  for (const tab of tabsStore.getState().tabs) {
    if (!tab.hasUnsavedChanges && writtenPaths.some((filePath) => isSamePath(filePath, tab.filePath))) reloadTab(tab.id);
  }
}

function followMovedTabs(movedPaths: { from: string; to: string }[]): void {
  if (movedPaths.length === 0) return;
  remapTabPaths((filePath) => movedPaths.find((move) => isSamePath(move.from, filePath))?.to ?? null);
}

function reportResult(result: SyncRunResult): void {
  const conflictCount = result.vaults.reduce((total, vault) => total + vault.conflictCopyPaths.length, 0);
  if (conflictCount > 0) {
    const subject = conflictCount === 1 ? 'A page was' : `${conflictCount} pages were`;
    notify(`${subject} changed on two devices. Both versions were kept; look for "(conflict" in the page list.`);
  }
  for (const vaultName of result.stoppedVaultNames) {
    notify(`"${vaultName}" was deleted on this device, so it no longer syncs here. Its copy stays in Google Drive; select it in Settings > Sync to download it again.`);
  }
  for (const failure of result.failures) notify(`Could not sync "${failure.vaultName}". ${failure.message}`, 'error');
}

async function applyResult(result: SyncRunResult): Promise<void> {
  knownVaultNames.set([...new Set([...knownVaultNames.get(), ...result.vaults.map((vault) => vault.vaultName)])]);
  if (result.stoppedVaultNames.length > 0) stoppedVaultNames.set([...new Set([...stoppedVaultNames.get(), ...result.stoppedVaultNames])]);
  applySyncedVaultChoices(result.vaultChoices);
  await refreshVaultList(false);
  if (!vaultStore.getState().activeVault) await openFallbackVault();
  followMovedTabs(result.vaults.flatMap((vault) => vault.movedPaths));
  reloadChangedTabs(result.vaults.flatMap((vault) => vault.writtenPaths));
  const hasChanges = result.vaults.some((vault) => vault.writtenPaths.length > 0 || vault.movedPaths.length > 0 || vault.deletedCount > 0);
  if (hasChanges) await emitVaultContentChanged();
  reportResult(result);
}

function failureSummary(result: SyncRunResult): string | null {
  if (result.failures.length === 0) return null;
  return `Could not sync ${result.failures.map((failure) => `"${failure.vaultName}"`).join(', ')}.`;
}

async function performSync(trigger: SyncTrigger): Promise<void> {
  const { appConfig, status } = vaultStore.getState();
  if (!appConfig.vaultsRootPath || status !== 'ready' || !(await cloudAccount.getAccount())) return;
  updateSyncStatus({ phase: 'syncing', message: null });
  try {
    await autosaveTabs(tabsStore.getState().tabs.map((tab) => tab.id));
    await refreshVaultList(false);
    const localVaults = vaultStore.getState().vaults.map(({ name, rootPath }) => ({ name, rootPath }));
    const result = await runSync(await createContext(), { localVaults, vaultChoices: vaultChoices.get(), stoppedVaultNames: new Set(stoppedVaultNames.get()), knownVaultNames: new Set(knownVaultNames.get()) });
    await applyResult(result);
    const failureMessage = failureSummary(result);
    updateSyncStatus({ phase: failureMessage ? 'failed' : 'idle', lastSyncedAt: Date.now(), message: failureMessage });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sync failed.';
    updateSyncStatus({ phase: 'failed', message });
    if (trigger !== 'automatic') notify(`Sync failed. ${message}`, 'error');
  }
}

export async function waitForRunningSync(): Promise<void> {
  await runningSync;
}

export function syncNow(trigger: SyncTrigger): Promise<void> {
  runningSync ??= performSync(trigger).finally(() => {
    runningSync = null;
  });
  return runningSync;
}
