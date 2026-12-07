// Types for vaults and their pages, and the shape of the vault store.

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
  // Pages of every vault, for links between vaults; the active vault's entry mirrors `pages`.
  pagesByVaultId: Readonly<Record<string, VaultPage[]>>;
}

export interface NewVaultInput {
  name: string;
  importSourcePath: string | null;
}
