// Discovers vaults in the vaults location (folders with .vault/vault.json) and resolves repeated
// ids and names from hand-copied folders.

import { fileSystem } from '../../adapters';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { getBaseName, joinPath, safeFileStem } from '../../core/paths';
import { uniqueName } from '../../core/uniqueNames';
import { createVaultConfig } from '../../core/vaultMetadata';
import { readVaultConfig, writeVaultConfig } from './vaultMetadataFiles';

const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

type VaultCandidate = { rootPath: string; config: NonNullable<Awaited<ReturnType<typeof readVaultConfig>>> };

async function readCandidates(vaultsRootPath: string): Promise<VaultCandidate[]> {
  const folderNames = (await fileSystem.listDirectories(vaultsRootPath)).sort(nameCollator.compare);
  const candidates = await Promise.all(
    folderNames.map(async (folderName) => {
      const rootPath = joinPath(vaultsRootPath, folderName);
      return { rootPath, config: await readVaultConfig(rootPath) };
    }),
  );
  return candidates.filter((candidate): candidate is VaultCandidate => candidate.config !== null);
}

// When two vaults claim one name, the one whose folder matches the name keeps it.
function ownsItsName({ rootPath, config }: VaultCandidate): boolean {
  return getBaseName(rootPath) === safeFileStem(config.name);
}

// A vault is any direct subfolder of the vaults location that holds .vault/vault.json.
// Hand-copied folders can repeat an id or a name; the later one gets a fresh id or a numbered name.
export async function scanVaults(vaultsRootPath: string): Promise<VaultRegistryEntry[]> {
  const candidates = await readCandidates(vaultsRootPath);
  const orderedCandidates = [...candidates.filter(ownsItsName), ...candidates.filter((candidate) => !ownsItsName(candidate))];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const vaults: VaultRegistryEntry[] = [];

  for (const { rootPath, config } of orderedCandidates) {
    const vaultId = config.id && !seenIds.has(config.id) ? config.id : crypto.randomUUID();
    const vaultName = uniqueName(config.name, (candidate) => seenNames.has(candidate));
    if (vaultId !== config.id || vaultName !== config.name) {
      await writeVaultConfig(rootPath, createVaultConfig(vaultId, vaultName, new Date(config.createdAt)));
    }
    seenIds.add(vaultId);
    seenNames.add(vaultName);
    vaults.push({ id: vaultId, name: vaultName, rootPath });
  }
  return vaults.sort((first, second) => nameCollator.compare(first.name, second.name));
}
