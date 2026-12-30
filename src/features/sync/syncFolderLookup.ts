// Looks up the GrapherMD folder in the signed-in account's Drive for the settings window: whether
// another device already synced, and which vaults it holds. A failed lookup reads as "none found".

import { cloudAccount } from '../../adapters';
import { findSyncFolder, type FoundSyncFolder } from '../../sync';

export function lookUpSyncFolder(): Promise<FoundSyncFolder | null> {
  return findSyncFolder(cloudAccount).catch(() => null);
}

export type { FoundSyncFolder };
