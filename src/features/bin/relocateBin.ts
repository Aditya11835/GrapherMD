import { fileSystem } from '../../adapters';
import { binDirectory, binItemDirectory } from '../../core/bin';
import { readBinItems, writeBinItems } from './binManifest';
import { binStore } from './binStore';
import type { RecordedMove } from './types';

// Moves the Bin to a new vaults location, merging with a Bin that already exists there.
// Every move is recorded so the caller can roll back if a later step fails.
export async function relocateBin(fromRootPath: string, toRootPath: string, recordMove: (move: RecordedMove) => void) {
  const sourceBin = binDirectory(fromRootPath);
  if (!(await fileSystem.pathExists(sourceBin))) return;

  const targetBin = binDirectory(toRootPath);
  if (!(await fileSystem.pathExists(targetBin))) {
    await fileSystem.movePath(sourceBin, targetBin);
    recordMove({ fromPath: sourceBin, toPath: targetBin });
    return;
  }

  const sourceItems = await readBinItems(fromRootPath);
  const targetItems = await readBinItems(toRootPath);
  for (const item of sourceItems) {
    const fromPath = binItemDirectory(fromRootPath, item.id);
    const toPath = binItemDirectory(toRootPath, item.id);
    await fileSystem.movePath(fromPath, toPath);
    recordMove({ fromPath, toPath });
  }
  await writeBinItems(toRootPath, [...targetItems, ...sourceItems]);
  await writeBinItems(fromRootPath, []);
  binStore.setState({ items: [...targetItems, ...sourceItems] });
}
