// IPC handlers for reading and writing the app config (vaults location, active vault). Every window
// hears about a saved config, so the settings window shows the same vaults location as the
// workspace. Validation and the allow-list update on save live in appConfigStore.

import { BrowserWindow, ipcMain } from 'electron';
import { parseAppConfig } from '../../src/core/appConfig';
import { loadAppConfig, saveAppConfig } from './appConfigStore';
import { IpcChannel } from './channels';

export function registerConfigHandlers(): void {
  ipcMain.handle(IpcChannel.readAppConfig, () => loadAppConfig());
  ipcMain.handle(IpcChannel.writeAppConfig, async (_event, rawConfig: unknown) => {
    await saveAppConfig(rawConfig);
    const savedConfig = parseAppConfig(rawConfig);
    for (const window of BrowserWindow.getAllWindows()) window.webContents.send(IpcChannel.appConfigChanged, savedConfig);
  });
}
