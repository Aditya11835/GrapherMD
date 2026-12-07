import { fileSystem } from '../../adapters';
import { getBaseName, isPathInside, joinPath, safeFileStem } from '../../core/paths';
import { createVaultConfig } from '../../core/vaultMetadata';
import type { NewVaultInput } from './types';
import { initializeVaultMetadata, readVaultConfig, writeVaultConfig } from './vaultMetadataFiles';
import { refreshVaultList, switchVault } from './vaultSession';
import { requireVaultsRootPath, vaultStore } from './vaultStore';
import { uniqueFolderPath } from './uniquePaths';

// Creates an empty vault folder, or copies an outside folder in as a new vault. Throws for inline form errors.
export async function createVault({ name, importSourcePath }: NewVaultInput): Promise<void> {
  const vaultsRootPath = requireVaultsRootPath();
  if (importSourcePath && isPathInside(vaultsRootPath, importSourcePath)) {
    throw new Error('This folder is already inside your vaults location.');
  }

  const vaultRootPath = await uniqueFolderPath(vaultsRootPath, safeFileStem(name));
  if (importSourcePath) await fileSystem.copyPath(importSourcePath, vaultRootPath);
  else await fileSystem.ensureDirectory(vaultRootPath);

  const vaultId = crypto.randomUUID();
  await initializeVaultMetadata(vaultRootPath, vaultId, name);
  await refreshVaultList(false);
  await switchVault(vaultId);
}

async function folderPathForName(currentRootPath: string, vaultName: string): Promise<string> {
  const vaultsRootPath = requireVaultsRootPath();
  const desiredFolderName = safeFileStem(vaultName);
  const currentFolderName = getBaseName(currentRootPath);
  if (desiredFolderName === currentFolderName) return currentRootPath;
  const isCaseOnlyChange = desiredFolderName.toLowerCase() === currentFolderName.toLowerCase();
  if (isCaseOnlyChange) return joinPath(vaultsRootPath, desiredFolderName);
  return uniqueFolderPath(vaultsRootPath, desiredFolderName);
}

// Renames the vault and its folder so the folder name keeps matching what the user sees.
export async function renameVault(vaultId: string, name: string): Promise<void> {
  const vaultEntry = vaultStore.getState().vaults.find((vault) => vault.id === vaultId);
  if (!vaultEntry) return;

  const nextRootPath = await folderPathForName(vaultEntry.rootPath, name);
  if (nextRootPath !== vaultEntry.rootPath) await fileSystem.movePath(vaultEntry.rootPath, nextRootPath);

  const existingConfig = await readVaultConfig(nextRootPath);
  const createdAt = existingConfig ? new Date(existingConfig.createdAt) : new Date();
  await writeVaultConfig(nextRootPath, createVaultConfig(vaultId, name, createdAt));
  await refreshVaultList(false);
}
