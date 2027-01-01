// Low-level disk operations used by the file handlers: existence checks, moves, copies, permanent
// removal, and removing emptied folders. Moves refuse to overwrite, and case-only renames work on
// case-insensitive disks.

import fs from 'node:fs/promises';
import path from 'node:path';
import { isInsideRoot } from './pathAccess';

export async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

function isCrossDeviceError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'EXDEV';
}

// On case-insensitive disks "a.md" and "A.md" are the same entry; on case-sensitive disks they can be
// two different files, and renaming onto the other one would overwrite it.
async function isSameEntry(firstPath: string, secondPath: string): Promise<boolean> {
  try {
    const [firstStats, secondStats] = await Promise.all([fs.stat(firstPath), fs.stat(secondPath)]);
    return firstStats.dev === secondStats.dev && firstStats.ino === secondStats.ino;
  } catch {
    return false;
  }
}

async function assertTargetIsFree(fromPath: string, toPath: string): Promise<void> {
  const isCaseOnlyRename = fromPath.toLowerCase() === toPath.toLowerCase() && (await isSameEntry(fromPath, toPath));
  if (!isCaseOnlyRename && (await pathExists(toPath))) {
    throw new Error(`Something named ${path.basename(toPath)} already exists there.`);
  }
  if (!isCaseOnlyRename && isInsideRoot(fromPath, toPath)) {
    throw new Error('A folder cannot be moved or copied into itself.');
  }
}

// Moves files or folders. Falls back to copy-then-delete when the target is on another drive.
export async function movePath(fromPath: string, toPath: string): Promise<void> {
  await assertTargetIsFree(fromPath, toPath);
  await fs.mkdir(path.dirname(toPath), { recursive: true });
  try {
    await fs.rename(fromPath, toPath);
  } catch (error) {
    if (!isCrossDeviceError(error)) throw error;
    await fs.cp(fromPath, toPath, { recursive: true, errorOnExist: true, force: false });
    await fs.rm(fromPath, { recursive: true, force: true });
  }
}

export async function copyPath(fromPath: string, toPath: string): Promise<void> {
  await assertTargetIsFree(fromPath, toPath);
  await fs.mkdir(path.dirname(toPath), { recursive: true });
  await fs.cp(fromPath, toPath, { recursive: true, errorOnExist: true, force: false });
}

// fs.rm deletes from storage directly; it never goes through the Windows Recycle Bin or the OS trash.
export async function removePathPermanently(targetPath: string): Promise<void> {
  await fs.rm(targetPath, { recursive: true, force: true });
}

// rmdir fails on a folder that still holds anything, so this can never delete a file.
export async function removeEmptyFolder(folderPath: string): Promise<boolean> {
  try {
    await fs.rmdir(folderPath);
    return true;
  } catch {
    return false;
  }
}
