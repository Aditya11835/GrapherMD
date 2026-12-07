// Reads and writes a vault's .vault metadata files and creates them for new or imported vaults.

import { fileSystem, readJsonFile, writeJsonFile } from '../../adapters';
import {
  createEmptyLinksIndex,
  createVaultConfig,
  linksIndexPath,
  parseVaultConfig,
  vaultConfigPath,
  type VaultConfig,
} from '../../core/vaultMetadata';

export async function readVaultConfig(vaultRootPath: string) {
  return parseVaultConfig(await readJsonFile(vaultConfigPath(vaultRootPath)));
}

export async function writeVaultConfig(vaultRootPath: string, vaultConfig: VaultConfig): Promise<void> {
  await writeJsonFile(vaultConfigPath(vaultRootPath), vaultConfig);
}

// Writes .vault/vault.json with the given identity and creates .vault/links-index.json when missing.
export async function initializeVaultMetadata(vaultRootPath: string, vaultId: string, vaultName: string): Promise<void> {
  const existingConfig = await readVaultConfig(vaultRootPath);
  const createdAt = existingConfig ? new Date(existingConfig.createdAt) : new Date();
  await writeVaultConfig(vaultRootPath, createVaultConfig(vaultId, vaultName, createdAt));

  const indexPath = linksIndexPath(vaultRootPath);
  if (!(await fileSystem.pathExists(indexPath))) await writeJsonFile(indexPath, createEmptyLinksIndex());
}
