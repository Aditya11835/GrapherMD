// Public API of the Google Drive sync engine. It runs without React or any feature: the app passes in
// file access, the Google account, and the vault operations it needs through a SyncContext.

export { findSyncFolder, runSync, type FoundSyncFolder } from './syncRun';
export { SYNC_FOLDER_NAME } from './driveTree';
export { removeVaultFromDrive } from './vaultRemoval';
export {
  areVaultChoicesEqual,
  isVaultSelected,
  mergeVaultChoices,
  parseVaultChoices,
} from './vaultChoices';
export type { LocalVault, SyncContext, VaultChoice, VaultChoices, SyncFailure, SyncRunOptions, SyncRunResult, VaultSyncResult } from './types';
