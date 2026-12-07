// Keeps the Bin current: loads it for the vaults location, purges items past the retention period,
// and repeats when the location changes and hourly while the app is open.

import { notifyError } from '../notifications';
import { vaultStore } from '../vault';
import { loadBinItems } from './binManifest';
import { purgeExpiredBinItems } from './deleteFromBin';

const PURGE_INTERVAL_MS = 60 * 60 * 1000;

async function loadAndPurgeBin(): Promise<void> {
  try {
    await loadBinItems();
    await purgeExpiredBinItems(new Date());
  } catch (error) {
    notifyError(error, 'Could not clean up the Bin.');
  }
}

// Loads the Bin for the current vaults location and purges items past the retention window,
// again whenever the location changes and once an hour while the app stays open.
export async function startBinMaintenance(): Promise<void> {
  let loadedRootPath = vaultStore.getState().appConfig.vaultsRootPath;
  vaultStore.subscribe(() => {
    const { vaultsRootPath } = vaultStore.getState().appConfig;
    if (vaultsRootPath === loadedRootPath) return;
    loadedRootPath = vaultsRootPath;
    void loadAndPurgeBin();
  });
  window.setInterval(() => void loadAndPurgeBin(), PURGE_INTERVAL_MS);
  await loadAndPurgeBin();
}
