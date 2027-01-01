// Which vaults sync, shared by every device through sync-settings.json in the GrapherMD folder. Each
// vault's choice records when it was made and the newer choice wins, so two devices changing
// different vaults both keep their changes. A vault with no recorded choice syncs.

import { isRecord } from '../core/guards';
import { downloadFile, uploadFile } from './driveClient';
import { SETTINGS_FILE_NAME, type RemoteSyncFolder } from './driveTree';
import type { SyncContext, VaultChoice, VaultChoices } from './types';

// Reading and writing the settings file needs only the account and this device's name.
export type DriveAccess = Pick<SyncContext, 'cloud' | 'deviceName'>;

const SETTINGS_FORMAT_VERSION = 1;

export function parseVaultChoices(value: unknown): VaultChoices {
  if (!isRecord(value)) return {};
  const choices: Record<string, VaultChoice> = {};
  for (const [vaultName, choice] of Object.entries(value)) {
    if (isRecord(choice) && typeof choice.isSelected === 'boolean' && typeof choice.changedAt === 'number') {
      choices[vaultName] = { isSelected: choice.isSelected, changedAt: choice.changedAt };
    }
  }
  return choices;
}

export function isVaultSelected(choices: VaultChoices, vaultName: string): boolean {
  return choices[vaultName]?.isSelected ?? true;
}

export function mergeVaultChoices(localChoices: VaultChoices, remoteChoices: VaultChoices): VaultChoices {
  const merged: Record<string, VaultChoice> = { ...remoteChoices };
  for (const [vaultName, localChoice] of Object.entries(localChoices)) {
    const remoteChoice = remoteChoices[vaultName];
    if (!remoteChoice || localChoice.changedAt >= remoteChoice.changedAt) merged[vaultName] = localChoice;
  }
  return merged;
}

export function areVaultChoicesEqual(first: VaultChoices, second: VaultChoices): boolean {
  const firstNames = Object.keys(first);
  if (firstNames.length !== Object.keys(second).length) return false;
  return firstNames.every((vaultName) => {
    const otherChoice = second[vaultName];
    return otherChoice?.isSelected === first[vaultName]?.isSelected && otherChoice?.changedAt === first[vaultName]?.changedAt;
  });
}

// An unreadable file counts as empty, so this device's choices replace it.
async function readRemoteChoices(context: DriveAccess, fileId: string | null): Promise<VaultChoices> {
  if (!fileId) return {};
  try {
    const settings: unknown = JSON.parse(new TextDecoder().decode(await downloadFile(context.cloud, fileId)));
    return isRecord(settings) ? parseVaultChoices(settings.vaults) : {};
  } catch {
    return {};
  }
}

const settingsFileBytes = (choices: VaultChoices) =>
  new TextEncoder().encode(`${JSON.stringify({ version: SETTINGS_FORMAT_VERSION, vaults: choices }, null, 2)}\n`);

// Returns the merged choices after writing them to Drive when Drive's copy differs.
export async function syncVaultChoices(context: DriveAccess, syncFolder: RemoteSyncFolder, localChoices: VaultChoices): Promise<VaultChoices> {
  const remoteChoices = await readRemoteChoices(context, syncFolder.settingsFileId);
  const mergedChoices = mergeVaultChoices(localChoices, remoteChoices);
  if (syncFolder.settingsFileId && areVaultChoicesEqual(mergedChoices, remoteChoices)) return mergedChoices;
  const target = syncFolder.settingsFileId
    ? ({ kind: 'existing', fileId: syncFolder.settingsFileId } as const)
    : ({ kind: 'new', name: SETTINGS_FILE_NAME, parentId: syncFolder.rootId } as const);
  await uploadFile(context.cloud, target, settingsFileBytes(mergedChoices), context.deviceName);
  return mergedChoices;
}
