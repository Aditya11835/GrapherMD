// Creating and renaming vaults: enforces unique vault names, writes vault metadata, imports folders
// by copy, and announces a renamed vault's folder move so links into it are updated.

import { fileSystem } from '../../adapters';
import { getBaseName, isPathInside, safeFileStem } from '../../core/paths';
import { createVaultConfig } from '../../core/vaultMetadata';
import type { NewVaultInput } from './types';
import { uniqueFolderPath } from './uniquePaths';
import { emitPathsMoved } from './vaultEvents';
import { initializeVaultMetadata, readVaultConfig, writeVaultConfig } from './vaultMetadataFiles';
import { refreshVaultList, switchVault } from './vaultSession';
import { requireVaultsRootPath, vaultStore } from './vaultStore';

// Vault names are compared exactly, so "Notes" and "notes" may coexist but two "Notes" may not.
async function assertVaultNameIsFree(name: string, exceptVaultId: string | null): Promise<void> {
  await refreshVaultList(false);
  const isTaken = vaultStore.getState().vaults.some((vault) => vault.name === name && vault.id !== exceptVaultId);
  if (isTaken) throw new Error(`A vault named "${name}" already exists. Choose another name.`);
}

// Creates an empty vault folder, or copies an outside folder in as a new vault. Throws for inline form errors.
export async function createVault({ name, importSourcePath }: NewVaultInput): Promise<void> {
  const vaultsRootPath = requireVaultsRootPath();
  if (importSourcePath && isPathInside(vaultsRootPath, importSourcePath)) {
    throw new Error('This folder is already inside your vaults location.');
  }
  await assertVaultNameIsFree(name, null);

  const vaultRootPath = await uniqueFolderPath(vaultsRootPath, safeFileStem(name));
  if (importSourcePath) await fileSystem.copyPath(importSourcePath, vaultRootPath);
  else await fileSystem.ensureDirectory(vaultRootPath);

  const vaultId = crypto.randomUUID();
  await initializeVaultMetadata(vaultRootPath, vaultId, name);
  await refreshVaultList(false);
  await switchVault(vaultId);
}

async function folderPathForName(currentRootPath: string, vaultName: string): Promise<string> {
  const desiredFolderName = safeFileStem(vaultName);
  const currentFolderName = getBaseName(currentRootPath);
  if (desiredFolderName === currentFolderName) return currentRootPath;
  return uniqueFolderPath(requireVaultsRootPath(), desiredFolderName, currentFolderName);
}

// Renames the vault and its folder so the folder name keeps matching what the user sees.
export async function renameVault(vaultId: string, name: string): Promise<void> {
  await assertVaultNameIsFree(name, vaultId);
  const vaultEntry = vaultStore.getState().vaults.find((vault) => vault.id === vaultId);
  if (!vaultEntry) throw new Error('This vault is no longer in your vaults folder.');

  const nextRootPath = await folderPathForName(vaultEntry.rootPath, name);
  if (nextRootPath !== vaultEntry.rootPath) await fileSystem.movePath(vaultEntry.rootPath, nextRootPath);

  const existingConfig = await readVaultConfig(nextRootPath);
  const createdAt = existingConfig ? new Date(existingConfig.createdAt) : new Date();
  await writeVaultConfig(nextRootPath, createVaultConfig(vaultId, name, createdAt));
  await refreshVaultList(false);
  // Links from other vaults reach this one through its folder name, so they follow the rename.
  if (nextRootPath !== vaultEntry.rootPath) await emitPathsMoved({ moves: [{ fromPath: vaultEntry.rootPath, toPath: nextRootPath }] });
}
