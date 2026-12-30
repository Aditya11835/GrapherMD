// The single settings window: a normal, resizable window (it can be maximized and made full screen)
// that opens beside the workspace, comes to the front if already open, and closes with the workspace.
// It can be opened at a category (Sync, from the sync setup prompt).

import type { BrowserWindow } from 'electron';
import { createAppWindow } from './appWindows';
import { IpcChannel } from './ipc/channels';

let settingsWindow: BrowserWindow | null = null;

export function openSettingsWindow(categoryId: string | null): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore();
    settingsWindow.focus();
    if (categoryId) settingsWindow.webContents.send(IpcChannel.showSettingsCategory, categoryId);
    return;
  }
  const viewQuery: Record<string, string> = categoryId ? { category: categoryId } : {};
  settingsWindow = createAppWindow({ view: 'settings', viewQuery, title: 'Settings', width: 960, height: 680, minWidth: 620, minHeight: 420 });
  // The shared page's <title> would otherwise rename the window to the app's name.
  settingsWindow.on('page-title-updated', (event) => event.preventDefault());
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

export function closeSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
}
