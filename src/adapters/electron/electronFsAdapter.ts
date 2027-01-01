// FileSystemAdapter implementation for the desktop app.
// Each method calls the preload bridge, which forwards to a main-process IPC handler; file URLs use
// the app's own scheme, which the main process serves.

import type { FileSystemAdapter } from '../FileSystemAdapter';
import { callDesktopApi, getDesktopApi } from './getDesktopApi';
import { localFileUrl } from './localFileUrl';

const bridge = () => getDesktopApi().fileSystem;

export const electronFsAdapter: FileSystemAdapter = {
  pickDirectory: () => callDesktopApi(() => bridge().pickDirectory()),
  listMarkdownFiles: (rootPath) => callDesktopApi(() => bridge().listMarkdownFiles(rootPath)),
  listDirectories: (directoryPath) => callDesktopApi(() => bridge().listDirectories(directoryPath)),
  readTextFile: (filePath) => callDesktopApi(() => bridge().readTextFile(filePath)),
  writeTextFile: (filePath, content) => callDesktopApi(() => bridge().writeTextFile(filePath, content)),
  writeBinaryFile: (filePath, bytes) => callDesktopApi(() => bridge().writeBinaryFile(filePath, bytes)),
  readBinaryFile: (filePath) => callDesktopApi(() => bridge().readBinaryFile(filePath)),
  listSyncFiles: (rootPath) => callDesktopApi(() => bridge().listSyncFiles(rootPath)),
  hashFile: (filePath) => callDesktopApi(() => bridge().hashFile(filePath)),
  getFileSize: (filePath) => callDesktopApi(() => bridge().getFileSize(filePath)),
  getFileUrl: (filePath) => Promise.resolve(localFileUrl(filePath)),
  ensureDirectory: (directoryPath) => callDesktopApi(() => bridge().ensureDirectory(directoryPath)),
  movePath: (fromPath, toPath) => callDesktopApi(() => bridge().movePath(fromPath, toPath)),
  copyPath: (fromPath, toPath) => callDesktopApi(() => bridge().copyPath(fromPath, toPath)),
  removePath: (binnedPath) => callDesktopApi(() => bridge().removePath(binnedPath)),
  removeEmptyFolder: (folderPath) => callDesktopApi(() => bridge().removeEmptyFolder(folderPath)),
  getDefaultVaultsRootPath: () => callDesktopApi(() => bridge().getDefaultVaultsRootPath()),
  pathExists: (targetPath) => callDesktopApi(() => bridge().pathExists(targetPath)),
  showOpenMarkdownDialog: () => callDesktopApi(() => bridge().showOpenMarkdownDialog()),
  showSaveMarkdownDialog: (defaultPath) =>
    callDesktopApi(() => bridge().showSaveMarkdownDialog(defaultPath)),
  showOpenAttachmentDialog: (kind) => callDesktopApi(() => bridge().showOpenAttachmentDialog(kind)),
};
