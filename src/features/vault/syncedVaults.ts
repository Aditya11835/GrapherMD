// Vault operations for sync: listing vault names without changing anything (for the settings
// window), and creating a vault that so far exists only in Google Drive, without switching to it.

import type { VaultRegistryEntry } from '../../core/appConfig';
import { joinPath, safeFileStem } from '../../core/paths';
import { fileSystem } from '../../adapters';
import { uniqueFolderPath } from './uniquePaths';
import { initializeVaultMetadata, readVaultConfig } from './vaultMetadataFiles';
import { refreshVaultList } from './vaultSession';
import { requireVaultsRootPath, vaultStore } from './vaultStore';

export async function readVaultNames(vaultsRootPath: string): Promise<string[]> {
  const folderNames = await fileSystem.listDirectories(vaultsRootPath);
  const configs = await Promise.all(folderNames.map((folderName) => readVaultConfig(joinPath(vaultsRootPath, folderName))));
  return configs.flatMap((config) => (config ? [config.name] : []));
}

export async function createVaultForSync(name: string): Promise<VaultRegistryEntry> {
  const vaultRootPath = await uniqueFolderPath(requireVaultsRootPath(), safeFileStem(name));
  await fileSystem.ensureDirectory(vaultRootPath);
  await initializeVaultMetadata(vaultRootPath, crypto.randomUUID(), name);
  await refreshVaultList(false);
  const created = vaultStore.getState().vaults.find((vault) => vault.rootPath === vaultRootPath);
  if (!created) throw new Error(`Could not create the vault "${name}" on this device.`);
  return created;
}
