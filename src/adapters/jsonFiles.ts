// Small helpers to read and write JSON files through any FileSystemAdapter.
// Unreadable or missing files read as null so callers can fall back to defaults.

import type { FileSystemAdapter } from './FileSystemAdapter';

export async function readJsonFile(fileSystem: FileSystemAdapter, filePath: string): Promise<unknown> {
  if (!(await fileSystem.pathExists(filePath))) return null;
  try {
    return JSON.parse(await fileSystem.readTextFile(filePath));
  } catch {
    return null;
  }
}

export async function writeJsonFile(fileSystem: FileSystemAdapter, filePath: string, value: unknown): Promise<void> {
  await fileSystem.writeTextFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
}
