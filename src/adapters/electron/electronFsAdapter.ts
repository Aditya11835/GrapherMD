// FileSystemAdapter implementation for the desktop app.
// Each method calls the preload bridge, which forwards to a main-process IPC handler.

import type { FileSystemAdapter } from '../FileSystemAdapter';
import { callDesktopApi, getDesktopApi } from './getDesktopApi';

const bridge = () => getDesktopApi().fileSystem;

export const electronFsAdapter: FileSystemAdapter = {
  pickDirectory: () => callDesktopApi(() => bridge().pickDirectory()),
  listMarkdownFiles: (rootPath) => callDesktopApi(() => bridge().listMarkdownFiles(rootPath)),
  listDirectories: (directoryPath) => callDesktopApi(() => bridge().listDirectories(directoryPath)),
  readTextFile: (filePath) => callDesktopApi(() => bridge().readTextFile(filePath)),
  writeTextFile: (filePath, content) => callDesktopApi(() => bridge().writeTextFile(filePath, content)),
  ensureDirectory: (directoryPath) => callDesktopApi(() => bridge().ensureDirectory(directoryPath)),
  movePath: (fromPath, toPath) => callDesktopApi(() => bridge().movePath(fromPath, toPath)),
  copyPath: (fromPath, toPath) => callDesktopApi(() => bridge().copyPath(fromPath, toPath)),
  removePath: (binnedPath) => callDesktopApi(() => bridge().removePath(binnedPath)),
  getDefaultVaultsRootPath: () => callDesktopApi(() => bridge().getDefaultVaultsRootPath()),
  pathExists: (targetPath) => callDesktopApi(() => bridge().pathExists(targetPath)),
  showOpenMarkdownDialog: () => callDesktopApi(() => bridge().showOpenMarkdownDialog()),
  showSaveMarkdownDialog: (defaultPath) =>
    callDesktopApi(() => bridge().showSaveMarkdownDialog(defaultPath)),
};
