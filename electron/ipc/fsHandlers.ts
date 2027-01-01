// IPC handlers for the file system channels (list, read, write text or bytes, file size, move, copy,
// remove, exists). Every path argument is checked against the allow-list in pathAccess before
// touching the disk.

import { app, ipcMain } from 'electron';
import type { Dirent } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { VaultFileEntry } from '../../src/adapters/FileSystemAdapter';
import { writeFileAtomic } from './atomicWrite';
import { IpcChannel } from './channels';
import { copyPath, movePath, pathExists, removeEmptyFolder, removePathPermanently } from './fileTransfers';
import { allowRootPath, expectString, resolveAllowedPath, resolveBinnedPath } from './pathAccess';

const SKIPPED_DIRECTORY_NAMES = new Set(['node_modules']);
const DEFAULT_VAULTS_FOLDER_NAME = 'GrapherMD Vaults';

function isVisible(dirent: Dirent): boolean {
  return !dirent.name.startsWith('.') && !SKIPPED_DIRECTORY_NAMES.has(dirent.name);
}

function isMarkdownFile(dirent: Dirent): boolean {
  return dirent.isFile() && dirent.name.toLowerCase().endsWith('.md');
}

async function toVaultFileEntry(rootPath: string, absolutePath: string): Promise<VaultFileEntry> {
  const stats = await fs.stat(absolutePath);
  return {
    path: absolutePath,
    relativePath: path.relative(rootPath, absolutePath).split(path.sep).join('/'),
    name: path.basename(absolutePath, path.extname(absolutePath)),
    modifiedAt: stats.mtimeMs,
  };
}

async function collectMarkdownFiles(rootPath: string, directoryPath: string): Promise<VaultFileEntry[]> {
  const visibleDirents = (await fs.readdir(directoryPath, { withFileTypes: true })).filter(isVisible);
  const nestedEntries = await Promise.all(
    visibleDirents
      .filter((dirent) => dirent.isDirectory())
      .map((dirent) => collectMarkdownFiles(rootPath, path.join(directoryPath, dirent.name))),
  );
  const fileEntries = await Promise.all(
    visibleDirents
      .filter(isMarkdownFile)
      .map((dirent) => toVaultFileEntry(rootPath, path.join(directoryPath, dirent.name))),
  );
  return [...fileEntries, ...nestedEntries.flat()];
}

async function listDirectories(directoryPath: string): Promise<string[]> {
  if (!(await pathExists(directoryPath))) return [];
  const dirents = await fs.readdir(directoryPath, { withFileTypes: true });
  return dirents.filter((dirent) => dirent.isDirectory() && isVisible(dirent)).map((dirent) => dirent.name);
}

function expectBytes(value: unknown): Uint8Array {
  if (!(value instanceof Uint8Array)) throw new Error('Expected the file content to be bytes.');
  return value;
}

async function fileSize(filePath: string): Promise<number | null> {
  try {
    const stats = await fs.stat(filePath);
    return stats.isFile() ? stats.size : null;
  } catch {
    return null;
  }
}

function defaultVaultsRootPath(): string {
  const defaultPath = path.join(app.getPath('documents'), DEFAULT_VAULTS_FOLDER_NAME);
  allowRootPath(defaultPath);
  return defaultPath;
}

export function registerFsHandlers(): void {
  ipcMain.handle(IpcChannel.listMarkdownFiles, (_event, rootPath: unknown) => {
    const resolvedRoot = resolveAllowedPath(rootPath);
    return collectMarkdownFiles(resolvedRoot, resolvedRoot);
  });
  ipcMain.handle(IpcChannel.listDirectories, (_event, directoryPath: unknown) =>
    listDirectories(resolveAllowedPath(directoryPath)),
  );
  ipcMain.handle(IpcChannel.readTextFile, (_event, filePath: unknown) =>
    fs.readFile(resolveAllowedPath(filePath), 'utf-8'),
  );
  ipcMain.handle(IpcChannel.writeTextFile, (_event, filePath: unknown, content: unknown) =>
    writeFileAtomic(resolveAllowedPath(filePath), expectString(content, 'content')),
  );
  ipcMain.handle(IpcChannel.writeBinaryFile, (_event, filePath: unknown, bytes: unknown) =>
    writeFileAtomic(resolveAllowedPath(filePath), expectBytes(bytes)),
  );
  ipcMain.handle(IpcChannel.getFileSize, (_event, filePath: unknown) => fileSize(resolveAllowedPath(filePath)));
  ipcMain.handle(IpcChannel.ensureDirectory, async (_event, directoryPath: unknown) => {
    await fs.mkdir(resolveAllowedPath(directoryPath), { recursive: true });
  });
  ipcMain.handle(IpcChannel.movePath, (_event, fromPath: unknown, toPath: unknown) =>
    movePath(resolveAllowedPath(fromPath), resolveAllowedPath(toPath)),
  );
  ipcMain.handle(IpcChannel.copyPath, (_event, fromPath: unknown, toPath: unknown) =>
    copyPath(resolveAllowedPath(fromPath), resolveAllowedPath(toPath)),
  );
  ipcMain.handle(IpcChannel.removePath, (_event, binnedPath: unknown) =>
    removePathPermanently(resolveBinnedPath(binnedPath)),
  );
  ipcMain.handle(IpcChannel.removeEmptyFolder, (_event, folderPath: unknown) =>
    removeEmptyFolder(resolveAllowedPath(folderPath)),
  );
  ipcMain.handle(IpcChannel.pathExists, (_event, targetPath: unknown) =>
    pathExists(resolveAllowedPath(targetPath)),
  );
  ipcMain.handle(IpcChannel.getDefaultVaultsRootPath, () => defaultVaultsRootPath());
}
