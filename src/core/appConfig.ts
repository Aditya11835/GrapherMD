// App config model (vaults location and active vault) with an empty default and a tolerant parser
// for config files that may be missing fields or hand-edited.

import { isNonEmptyString, isRecord } from './guards';

export interface VaultRegistryEntry {
  id: string;
  name: string;
  rootPath: string;
}

export interface AppConfig {
  version: 1;
  vaultsRootPath: string | null;
  activeVaultId: string | null;
}

export function createEmptyAppConfig(): AppConfig {
  return { version: 1, vaultsRootPath: null, activeVaultId: null };
}

export function parseAppConfig(value: unknown): AppConfig {
  if (!isRecord(value)) return createEmptyAppConfig();
  return {
    version: 1,
    vaultsRootPath: isNonEmptyString(value.vaultsRootPath) ? value.vaultsRootPath : null,
    activeVaultId: isNonEmptyString(value.activeVaultId) ? value.activeVaultId : null,
  };
}
