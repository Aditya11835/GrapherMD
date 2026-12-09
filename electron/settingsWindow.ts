// The single settings window: a normal, resizable window (it can be maximized and made full screen)
// that opens beside the workspace, comes to the front if already open, and closes with the workspace.

import type { BrowserWindow } from 'electron';
import { createAppWindow } from './appWindows';

let settingsWindow: BrowserWindow | null = null;

export function openSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore();
    settingsWindow.focus();
    return;
  }
  settingsWindow = createAppWindow({ view: 'settings', title: 'Settings', width: 960, height: 680, minWidth: 620, minHeight: 420 });
  // The shared page's <title> would otherwise rename the window to the app's name.
  settingsWindow.on('page-title-updated', (event) => event.preventDefault());
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

export function closeSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
}
