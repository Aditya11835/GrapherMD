import type { AppConfig, VaultRegistryEntry } from '../../core/appConfig';

export type ActiveVault = VaultRegistryEntry;

export type VaultLoadStatus = 'loading' | 'needs-location' | 'ready';

// A page's identity is its path; the title is what the user sees and may repeat.
export interface VaultPage {
  path: string;
  relativePath: string;
  title: string;
  modifiedAt: number;
}

export interface VaultState {
  status: VaultLoadStatus;
  appConfig: AppConfig;
  vaults: VaultRegistryEntry[];
  activeVault: ActiveVault | null;
  pages: VaultPage[];
}

export interface NewVaultInput {
  name: string;
  importSourcePath: string | null;
}
