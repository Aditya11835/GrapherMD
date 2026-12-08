// IPC handlers for reading and writing the app config (vaults location, active vault).
// Validation and the allow-list update on save live in appConfigStore.

import { ipcMain } from 'electron';
import { loadAppConfig, saveAppConfig } from './appConfigStore';
import { IpcChannel } from './channels';

export function registerConfigHandlers(): void {
  ipcMain.handle(IpcChannel.readAppConfig, () => loadAppConfig());
  ipcMain.handle(IpcChannel.writeAppConfig, (_event, rawConfig: unknown) => saveAppConfig(rawConfig));
}
