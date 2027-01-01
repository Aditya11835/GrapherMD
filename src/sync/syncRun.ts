// One full sync: finds (or creates) the GrapherMD folder in Drive, merges which vaults sync with the
// choices other devices made, pairs vaults on this device with
// Drive's vault folders by name, creates vaults that exist only on one side, and syncs each selected
// vault. One vault failing does not stop the others.

import type { CloudAccountAdapter } from '../adapters';
import { createFolder, listAppFiles } from './driveClient';
import { readSyncFolder, SYNC_FOLDER_NAME, type RemoteSyncFolder, type RemoteVaultTree } from './driveTree';
import type { LocalVault, SyncContext, SyncRunOptions, SyncRunResult, VaultChoices } from './types';
import { isVaultSelected, syncVaultChoices } from './vaultChoices';
import { syncVault } from './vaultSync';

const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export interface FoundSyncFolder {
  vaultNames: string[];
}

// Used right after sign-in on a device, to offer syncing what other devices already uploaded.
export async function findSyncFolder(cloud: CloudAccountAdapter): Promise<FoundSyncFolder | null> {
  const syncFolder = readSyncFolder(await listAppFiles(cloud));
  return syncFolder ? { vaultNames: [...syncFolder.vaults.keys()].sort(nameCollator.compare) } : null;
}

async function openSyncFolder(cloud: CloudAccountAdapter): Promise<RemoteSyncFolder> {
  const existingFolder = readSyncFolder(await listAppFiles(cloud));
  if (existingFolder) return existingFolder;
  return { rootId: await createFolder(cloud, SYNC_FOLDER_NAME, 'root'), settingsFileId: null, vaults: new Map() };
}

async function remoteTreeFor(context: SyncContext, syncFolder: RemoteSyncFolder, vaultName: string): Promise<RemoteVaultTree> {
  const existingTree = syncFolder.vaults.get(vaultName);
  if (existingTree) return existingTree;
  const folderId = await createFolder(context.cloud, vaultName, syncFolder.rootId);
  return { folderId, folderIds: new Map([['', folderId]]), files: new Map() };
}

function vaultNamesToSync(syncFolder: RemoteSyncFolder, options: SyncRunOptions, vaultChoices: VaultChoices): string[] {
  const allNames = new Set([...options.localVaults.map((vault) => vault.name), ...syncFolder.vaults.keys()]);
  const isSyncedHere = (name: string) => isVaultSelected(vaultChoices, name) && !options.stoppedVaultNames.has(name);
  return [...allNames].filter(isSyncedHere).sort(nameCollator.compare);
}

export async function runSync(context: SyncContext, options: SyncRunOptions): Promise<SyncRunResult> {
  const syncFolder = await openSyncFolder(context.cloud);
  const vaultChoices = await syncVaultChoices(context, syncFolder, options.vaultChoices);
  const result: SyncRunResult = { vaults: [], failures: [], stoppedVaultNames: [], vaultChoices };
  for (const vaultName of vaultNamesToSync(syncFolder, options, vaultChoices)) {
    const localVault: LocalVault | undefined = options.localVaults.find((vault) => vault.name === vaultName);
    // Deleted on this device after syncing: keep Drive's copy rather than downloading it straight back.
    if (!localVault && options.knownVaultNames.has(vaultName)) {
      result.stoppedVaultNames.push(vaultName);
      continue;
    }
    try {
      const vault = localVault ?? (await context.createLocalVault(vaultName));
      result.vaults.push(await syncVault(context, vault, await remoteTreeFor(context, syncFolder, vaultName)));
    } catch (error) {
      result.failures.push({ vaultName, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return result;
}
