// IPC handlers for native dialogs: pick a folder, open a Markdown file, and Save As.
// Paths the user picks here are added to the allow-list so the renderer may then access them.

import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent } from 'electron';
import { loadAppConfig, saveAppConfig } from './appConfigStore';
import { IpcChannel } from './channels';
import { allowFilePath, allowRootPath, expectString } from './pathAccess';

const MARKDOWN_FILTERS = [{ name: 'Markdown', extensions: ['md', 'markdown'] }];

function senderWindow(event: IpcMainInvokeEvent): BrowserWindow {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window) throw new Error('The requesting window is no longer open.');
  return window;
}

async function pickDirectory(event: IpcMainInvokeEvent): Promise<string | null> {
  const result = await dialog.showOpenDialog(senderWindow(event), {
    title: 'Choose a vault folder',
    properties: ['openDirectory', 'createDirectory'],
  });
  const directoryPath = result.canceled ? undefined : result.filePaths[0];
  if (!directoryPath) return null;
  allowRootPath(directoryPath);
  return directoryPath;
}

async function showOpenMarkdownDialog(event: IpcMainInvokeEvent): Promise<string | null> {
  const result = await dialog.showOpenDialog(senderWindow(event), {
    title: 'Open Markdown file',
    properties: ['openFile'],
    filters: MARKDOWN_FILTERS,
  });
  const filePath = result.canceled ? undefined : result.filePaths[0];
  if (!filePath) return null;
  allowFilePath(filePath);
  return filePath;
}

async function showSaveMarkdownDialog(event: IpcMainInvokeEvent, defaultPath: unknown): Promise<string | null> {
  const result = await dialog.showSaveDialog(senderWindow(event), {
    title: 'Save as',
    defaultPath: expectString(defaultPath, 'defaultPath'),
    filters: MARKDOWN_FILTERS,
  });
  if (result.canceled || !result.filePath) return null;
  allowFilePath(result.filePath);
  return result.filePath;
}

export function registerDialogHandlers(): void {
  ipcMain.handle(IpcChannel.pickDirectory, pickDirectory);
  ipcMain.handle(IpcChannel.showOpenMarkdownDialog, showOpenMarkdownDialog);
  ipcMain.handle(IpcChannel.showSaveMarkdownDialog, showSaveMarkdownDialog);
  ipcMain.handle(IpcChannel.readAppConfig, () => loadAppConfig());
  ipcMain.handle(IpcChannel.writeAppConfig, (_event, rawConfig: unknown) => saveAppConfig(rawConfig));
}
