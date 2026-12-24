// Crash-safe file writing: content goes to a temp file that is then renamed over the target.
// Also identifies "file not found" errors so callers can treat them as empty results.

import fs from 'node:fs/promises';
import path from 'node:path';

// Writing to a temp file and renaming prevents a half-written note if the app crashes mid-save.
export async function writeFileAtomic(targetPath: string, content: string | Uint8Array): Promise<void> {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, content, typeof content === 'string' ? 'utf-8' : undefined);
  try {
    await fs.rename(tempPath, targetPath);
  } catch (error) {
    await fs.rm(tempPath, { force: true });
    throw error;
  }
}

export function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}
