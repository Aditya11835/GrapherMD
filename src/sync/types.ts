// Shapes shared by the sync engine: what it needs from the app (file access, the Google account,
// and a few vault operations it cannot do on its own) and what one sync reports back.

import type { CloudAccountAdapter, FileSystemAdapter } from '../adapters';

// Whether a vault syncs on the user's devices, and when that was chosen, so the newer choice wins.
export interface VaultChoice {
  isSelected: boolean;
  changedAt: number;
}

export type VaultChoices = Readonly<Record<string, VaultChoice>>;

export interface LocalVault {
  name: string;
  rootPath: string;
}

export interface SyncContext {
  fileSystem: FileSystemAdapter;
  cloud: CloudAccountAdapter;
  deviceName: string;
  now: Date;
  // True for a file open with edits that are not saved yet; Drive never overwrites it.
  isFileBusy(filePath: string): boolean;
  // Files deleted on another device go to this device's Bin, so they can be restored.
  moveFilesToBin(vault: LocalVault, relativePaths: string[]): Promise<void>;
  // A vault that exists only in Drive is created on this device before its files are downloaded.
  createLocalVault(name: string): Promise<LocalVault>;
}

export interface VaultSyncResult {
  vaultName: string;
  // Absolute paths of files this sync wrote on this device, so open tabs can reload them.
  writtenPaths: string[];
  // Files this sync renamed or moved on this device to follow another device, so open tabs follow too.
  movedPaths: { from: string; to: string }[];
  conflictCopyPaths: string[];
  uploadedCount: number;
  downloadedCount: number;
  deletedCount: number;
}

export interface SyncFailure {
  vaultName: string;
  message: string;
}

export interface SyncRunResult {
  vaults: VaultSyncResult[];
  failures: SyncFailure[];
  // Vaults synced before but deleted on this device since; they stay in Drive and stop syncing here.
  stoppedVaultNames: string[];
  // Which vaults sync, merged with the choices made on other devices.
  vaultChoices: VaultChoices;
}

export interface SyncRunOptions {
  localVaults: LocalVault[];
  vaultChoices: VaultChoices;
  // Vaults deleted on this device after syncing; only this device stops syncing them.
  stoppedVaultNames: ReadonlySet<string>;
  // Vaults this device has synced before.
  knownVaultNames: ReadonlySet<string>;
}
