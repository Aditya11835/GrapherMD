// Removes folders a sync left empty, so renamed or deleted pages leave no stray folders behind.
// Locally, only folders this sync moved or binned files out of, with a removal that fails on any
// folder still holding something. In Drive, any vault folder that no longer holds a synced file,
// once Drive confirms it is empty; trashed folders stay restorable there for 30 days.

import { getDirName } from '../core/paths';
import { hasChildren, trashFile } from './driveClient';
import { absolutePathOf, type VaultRun } from './vaultRun';

const byDepthDeepestFirst = (first: string, second: string) => second.split('/').length - first.split('/').length;
const isHiddenPath = (folderPath: string) => folderPath.split('/').some((part) => part.startsWith('.'));

// Walks up from each vacated folder, removing it while it is empty; the vault folder itself stays.
export async function removeVacatedLocalFolders(run: VaultRun): Promise<void> {
  for (const vacatedFolder of [...run.vacatedFolders].sort(byDepthDeepestFirst)) {
    for (let folderPath = vacatedFolder; folderPath !== ''; folderPath = getDirName(folderPath)) {
      if (!(await run.context.fileSystem.removeEmptyFolder(absolutePathOf(run, folderPath)))) break;
    }
  }
}

// Deepest first, so a parent holding only emptied subfolders is seen as empty too. Hidden folders
// such as .vault hold files that sync separately and are never touched.
export async function trashEmptyRemoteFolders(run: VaultRun): Promise<void> {
  const syncedPaths = Object.keys(run.manifest.files);
  const candidates = [...run.tree.folderIds.keys()]
    .filter((folderPath) => folderPath !== '' && !isHiddenPath(folderPath))
    .filter((folderPath) => !syncedPaths.some((filePath) => filePath.startsWith(`${folderPath}/`)))
    .sort(byDepthDeepestFirst);
  for (const folderPath of candidates) {
    const folderId = run.tree.folderIds.get(folderPath);
    if (!folderId || (await hasChildren(run.context.cloud, folderId))) continue;
    await trashFile(run.context.cloud, folderId);
    run.tree.folderIds.delete(folderPath);
  }
}
