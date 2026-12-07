// Moves every vault and the Bin to a new vaults location, rolling back completed moves if any step fails.

import { fileSystem } from '../../adapters';
import { getBaseName, isPathInside } from '../../core/paths';
import { relocateBin, type RecordedMove } from '../bin';
import { refreshVaultList, requireVaultsRootPath, uniqueFolderPath, updateAppConfig, vaultStore } from '../vault';

async function rollBack(recordedMoves: RecordedMove[]): Promise<void> {
  for (const { fromPath, toPath } of [...recordedMoves].reverse()) {
    try {
      await fileSystem.movePath(toPath, fromPath);
    } catch (error) {
      console.error(`Could not move ${toPath} back to ${fromPath}.`, error);
    }
  }
}

async function moveEverything(fromRootPath: string, toRootPath: string, recordMove: (move: RecordedMove) => void) {
  for (const vault of vaultStore.getState().vaults) {
    const toPath = await uniqueFolderPath(toRootPath, getBaseName(vault.rootPath));
    await fileSystem.movePath(vault.rootPath, toPath);
    recordMove({ fromPath: vault.rootPath, toPath });
  }
  await relocateBin(fromRootPath, toRootPath, recordMove);
}

// Moves every vault and the Bin into a new location. If any step fails, completed moves are undone.
export async function relocateVaults(newRootPath: string): Promise<void> {
  const currentRootPath = requireVaultsRootPath();
  const isSameLocation = isPathInside(newRootPath, currentRootPath) && isPathInside(currentRootPath, newRootPath);
  if (isSameLocation) return;
  if (isPathInside(currentRootPath, newRootPath)) {
    throw new Error('Choose a folder outside your current vaults location.');
  }

  await refreshVaultList(false);
  await fileSystem.ensureDirectory(newRootPath);
  const recordedMoves: RecordedMove[] = [];
  try {
    await moveEverything(currentRootPath, newRootPath, (move) => recordedMoves.push(move));
    await updateAppConfig((config) => ({ ...config, vaultsRootPath: newRootPath }));
  } catch (error) {
    await rollBack(recordedMoves);
    throw error;
  }
  await refreshVaultList(false);
}
