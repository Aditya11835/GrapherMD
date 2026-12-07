import { fileSystem } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { joinPath } from '../../core/paths';
import { createVaultConfig } from '../../core/vaultMetadata';
import { readVaultConfig, writeVaultConfig } from './vaultMetadataFiles';

const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

// A vault is any direct subfolder of the vaults location that holds .vault/vault.json.
export async function scanVaults(vaultsRootPath: string): Promise<VaultRegistryEntry[]> {
  const folderNames = (await fileSystem.listDirectories(vaultsRootPath)).sort(nameCollator.compare);
  const candidates = await Promise.all(
    folderNames.map(async (folderName) => {
      const rootPath = joinPath(vaultsRootPath, folderName);
      return { rootPath, vaultConfig: await readVaultConfig(rootPath) };
    }),
  );

  const seenIds = new Set<string>();
  const vaults: VaultRegistryEntry[] = [];
  for (const { rootPath, vaultConfig } of candidates) {
    if (!vaultConfig) continue;
    let vaultId = vaultConfig.id;
    // Folders copied by hand can carry a duplicate id; give the later one a fresh identity.
    if (!vaultId || seenIds.has(vaultId)) {
      vaultId = crypto.randomUUID();
      await writeVaultConfig(rootPath, createVaultConfig(vaultId, vaultConfig.name, new Date(vaultConfig.createdAt)));
    }
    seenIds.add(vaultId);
    vaults.push({ id: vaultId, name: vaultConfig.name, rootPath });
  }
  return vaults.sort((first, second) => nameCollator.compare(first.name, second.name));
}
