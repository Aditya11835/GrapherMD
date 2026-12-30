// File system IPC used by sync: lists every visible file in a vault with its size and change time,
// hashes a file with MD5 (the checksum Google Drive reports, so local and remote copies can be
// compared without downloading), and reads a file's bytes for upload. Paths go through the allow-list.

import { ipcMain } from 'electron';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { SyncFileEntry } from '../../src/adapters/FileSystemAdapter';
import { IpcChannel } from './channels';
import { resolveAllowedPath } from './pathAccess';

// Hidden entries (.vault metadata, .git, and the like) are handled separately or not synced at all.
const isSyncedName = (name: string) => !name.startsWith('.') && name !== 'node_modules';

async function collectFiles(rootPath: string, directoryPath: string): Promise<SyncFileEntry[]> {
  const dirents = (await fs.readdir(directoryPath, { withFileTypes: true })).filter((dirent) => isSyncedName(dirent.name));
  const nested = await Promise.all(
    dirents.filter((dirent) => dirent.isDirectory()).map((dirent) => collectFiles(rootPath, path.join(directoryPath, dirent.name))),
  );
  const files = await Promise.all(
    dirents
      .filter((dirent) => dirent.isFile())
      .map(async (dirent) => {
        const absolutePath = path.join(directoryPath, dirent.name);
        const stats = await fs.stat(absolutePath);
        return { relativePath: path.relative(rootPath, absolutePath).split(path.sep).join('/'), size: stats.size, modifiedAt: stats.mtimeMs };
      }),
  );
  return [...files, ...nested.flat()];
}

function md5OfFile(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('md5');
    createReadStream(filePath)
      .on('data', (chunk) => hash.update(chunk))
      .on('error', reject)
      .on('end', () => resolve(hash.digest('hex')));
  });
}

export function registerSyncFileHandlers(): void {
  ipcMain.handle(IpcChannel.listSyncFiles, (_event, rootPath: unknown) => {
    const resolvedRoot = resolveAllowedPath(rootPath);
    return collectFiles(resolvedRoot, resolvedRoot);
  });
  ipcMain.handle(IpcChannel.hashFile, (_event, filePath: unknown) => md5OfFile(resolveAllowedPath(filePath)));
  ipcMain.handle(IpcChannel.readBinaryFile, async (_event, filePath: unknown) => new Uint8Array(await fs.readFile(resolveAllowedPath(filePath))));
}
