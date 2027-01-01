// Public API of the vault feature.

export { VaultSwitcher } from './VaultSwitcher';
export { WelcomeScreen } from './WelcomeScreen';
export {
  chooseVaultsLocation,
  initializeVaults,
  openFallbackVault,
  refreshPages,
  refreshVaultList,
  switchVault,
  useVaultListRefreshOnFocus,
} from './vaultSession';
export { createVault, renameVault } from './vaultLifecycle';
export { createVaultForSync, readVaultNames } from './syncedVaults';
export { canMovePageNode, createPage, createPageAtPath, movePageNode, renamePage } from './pageService';
export { findVaultOfPath, listVaultPages, locatePage, refreshAllVaultPages, storeVaultPages, type LocatedPage } from './vaultPages';
export { emitPathsMoved, emitVaultContentChanged, onPathsMoved, onVaultContentChanged, type PathMove, type PathsMovedEvent } from './vaultEvents';
export { uniqueFolderPath, uniquePageStem } from './uniquePaths';
export { readPageTitles, updatePageTitles } from './pageTitlesFile';
export {
  activePageRelativePath,
  markPageEdited,
  requireActiveVault,
  requireVaultsRootPath,
  updateAppConfig,
  useActiveVault,
  usePagesByVaultId,
  useRegisteredVaults,
  useVaultPages,
  useVaultsRootPath,
  useVaultStatus,
  vaultStore,
} from './vaultStore';
export type { ActiveVault, NewVaultInput, VaultPage } from './types';
