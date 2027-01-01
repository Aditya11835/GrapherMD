// Deletes a vault from Google Drive for every device. It first records in the shared settings that
// the vault no longer syncs, so a device syncing afterwards does not upload it again, then moves the
// vault's folder to the Drive trash. Copies on devices are not touched.

import { listAppFiles, trashFile } from './driveClient';
import { readSyncFolder } from './driveTree';
import type { VaultChoices } from './types';
import { syncVaultChoices, type DriveAccess } from './vaultChoices';

// Returns the vault choices after the change, merged with those of other devices.
export async function removeVaultFromDrive(access: DriveAccess, vaultName: string, localChoices: VaultChoices, now: number): Promise<VaultChoices> {
  const choices: VaultChoices = { ...localChoices, [vaultName]: { isSelected: false, changedAt: now } };
  const syncFolder = readSyncFolder(await listAppFiles(access.cloud));
  if (!syncFolder) return choices;
  const mergedChoices = await syncVaultChoices(access, syncFolder, choices);
  const vaultTree = syncFolder.vaults.get(vaultName);
  if (vaultTree) await trashFile(access.cloud, vaultTree.folderId);
  return mergedChoices;
}
