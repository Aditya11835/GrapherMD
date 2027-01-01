// Public API of the sync feature: the workspace's sync scheduler and setup prompt, and what the
// Sync settings read and change (account, vault selection, frequency, status).

export { SYNC_SETTINGS_CATEGORY_ID, SyncSetupPrompt } from './SyncSetupPrompt';
export { useCloudAccount } from './cloudAccountStore';
export { deleteVaultFromDrive } from './driveVaultRemoval';
export { lookUpSyncFolder, type FoundSyncFolder } from './syncFolderLookup';
export { useSyncScheduler } from './useSyncScheduler';
export {
  isVaultSyncedHere,
  setVaultsSelected,
  stoppedVaultNames,
  syncFrequency,
  vaultChoices,
  type SyncFrequency,
} from './syncPreferences';
export { syncStatus, type SyncStatus } from './syncStatus';
