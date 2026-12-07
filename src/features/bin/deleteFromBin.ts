// Permanent deletion from the Bin, for items the user selects and for items past retention.

import { fileSystem } from '../../adapters';
import { binItemDirectory, isBinItemExpired } from '../../core/bin';
import { requireVaultsRootPath } from '../vault';
import { saveBinItems } from './binManifest';
import { binStore } from './binStore';

// Removes the files from storage; this does not pass through the OS trash or Windows Recycle Bin.
export async function deleteBinItemsPermanently(itemIds: ReadonlySet<string>): Promise<void> {
  const vaultsRootPath = requireVaultsRootPath();
  const { items } = binStore.getState();
  for (const item of items.filter((binItem) => itemIds.has(binItem.id))) {
    await fileSystem.removePath(binItemDirectory(vaultsRootPath, item.id));
  }
  await saveBinItems(vaultsRootPath, items.filter((binItem) => !itemIds.has(binItem.id)));
}

export async function purgeExpiredBinItems(now: Date): Promise<void> {
  const expiredIds = new Set(
    binStore.getState().items.filter((item) => isBinItemExpired(item.deletedAt, now)).map((item) => item.id),
  );
  if (expiredIds.size > 0) await deleteBinItemsPermanently(expiredIds);
}
