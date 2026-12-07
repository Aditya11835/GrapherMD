import type { VaultFileEntry } from '../../adapters';
import type { AppConfig, VaultRegistryEntry } from '../../core/appConfig';

export type ActiveVault = VaultRegistryEntry;

export type VaultLoadStatus = 'loading' | 'needs-location' | 'ready';

export interface VaultState {
  status: VaultLoadStatus;
  appConfig: AppConfig;
  vaults: VaultRegistryEntry[];
  activeVault: ActiveVault | null;
  pages: VaultFileEntry[];
}

export interface NewVaultInput {
  name: string;
  importSourcePath: string | null;
}
