// Finds free folder names and page file names on disk, comparing names without case so files stay
// distinct on case-insensitive disks.

import { fileSystem } from '../../adapters';
import { namesUsedInFolder } from '../../core/pageTree';
import { joinPath } from '../../core/paths';
import { createCaseInsensitiveNameSet, uniqueName } from '../../core/uniqueNames';

async function isNameFree(parentPath: string, candidateName: string, extensions: string[]): Promise<boolean> {
  for (const extension of extensions) {
    if (await fileSystem.pathExists(joinPath(parentPath, `${candidateName}${extension}`))) return false;
  }
  return true;
}

async function firstFreeName(
  parentPath: string,
  baseName: string,
  usedNames: string[],
  extensions: string[],
  exceptName = '',
): Promise<string> {
  const isUsed = createCaseInsensitiveNameSet(usedNames);
  // A case-only rename finds itself on case-insensitive disks; that is not a clash.
  const isSelf = (candidate: string) => candidate.toLowerCase() === exceptName.toLowerCase();
  const rejectedNames: string[] = [];
  // The listing can miss hidden or non-Markdown entries, so the disk has the final say.
  for (;;) {
    const candidateName = uniqueName(baseName, (candidate) => isUsed(candidate) || rejectedNames.includes(candidate));
    if (isSelf(candidateName) || (await isNameFree(parentPath, candidateName, extensions))) return candidateName;
    rejectedNames.push(candidateName);
  }
}

// Returns "<parent>/<name>", or "<name> 2", "<name> 3"... Names are compared without case, and
// exceptName (the folder being renamed) does not count as taken.
export async function uniqueFolderPath(parentPath: string, baseName: string, exceptName?: string): Promise<string> {
  const usedNames = (await fileSystem.listDirectories(parentPath)).filter((name) => name !== exceptName);
  return joinPath(parentPath, await firstFreeName(parentPath, baseName, usedNames, [''], exceptName));
}

// A page stem is free only when neither "<stem>.md" nor a sub-page folder "<stem>/" uses it.
export async function uniquePageStem(
  vaultRootPath: string,
  vaultRelativePaths: string[],
  folderRelativePath: string,
  baseStem: string,
  exceptStem?: string,
): Promise<string> {
  const usedNames = namesUsedInFolder(vaultRelativePaths, folderRelativePath).filter((name) => name !== exceptStem);
  const parentPath = joinPath(vaultRootPath, folderRelativePath);
  return firstFreeName(parentPath, baseStem, usedNames, ['.md', ''], exceptStem);
}
