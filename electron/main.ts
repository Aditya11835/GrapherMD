// Electron main process entry point.
// Applies the graphics startup switches (restarting a packaged Linux build once if the GPU driver
// environment needs it), declares the scheme that shows vault images, loads the saved Google account,
// creates the workspace window (warning if the vaults sit in the install folder), installs the minimal
// application menu, and registers every IPC handler module before the window loads. Closing the
// workspace also closes the settings window.

import { app, Menu, type BrowserWindow } from 'electron';
import { createAppWindow } from './appWindows';
import { applyGraphicsSwitches, relaunchWithGpuEnvironment } from './graphicsSwitches';
import { loadAppConfig } from './ipc/appConfigStore';
import { declareLocalFileScheme, registerAttachmentHandlers } from './ipc/attachmentHandlers';
import { registerCloudAccountHandlers } from './ipc/cloudAccountHandlers';
import { registerConfigHandlers } from './ipc/configHandlers';
import { registerDialogHandlers } from './ipc/dialogHandlers';
import { registerFsHandlers } from './ipc/fsHandlers';
import { loadStoredAccount } from './ipc/googleTokens';
import { registerSettingsHandlers } from './ipc/settingsHandlers';
import { registerSyncFileHandlers } from './ipc/syncFileHandlers';
import { registerWindowHandlers } from './ipc/windowHandlers';
import { warnIfVaultsInInstallFolder } from './installLocation';
import { closeSettingsWindow } from './settingsWindow';

let workspaceWindow: BrowserWindow | null = null;

function installApplicationMenu(): void {
  // macOS needs Edit menu roles for clipboard shortcuts; elsewhere the default menu's reload
  // shortcuts would bypass the unsaved-changes guard, so the renderer owns all shortcuts.
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
    return;
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]));
}

function createMainWindow(): void {
  const mainWindow = createAppWindow({ view: 'workspace', title: 'GrapherMD', width: 1280, height: 820, minWidth: 720, minHeight: 480 });
  workspaceWindow = mainWindow;
  // Settings only make sense beside the workspace, and would otherwise keep the app running.
  mainWindow.on('closed', () => {
    if (workspaceWindow === mainWindow) workspaceWindow = null;
    closeSettingsWindow();
  });
}

async function startApp(): Promise<void> {
  await app.whenReady();
  installApplicationMenu();
  registerFsHandlers();
  registerDialogHandlers();
  registerConfigHandlers();
  registerWindowHandlers();
  registerSettingsHandlers(() => workspaceWindow);
  registerAttachmentHandlers();
  registerSyncFileHandlers();
  registerCloudAccountHandlers();
  const [appConfig] = await Promise.all([loadAppConfig(), loadStoredAccount()]);
  createMainWindow();
  if (workspaceWindow) warnIfVaultsInInstallFolder(workspaceWindow, appConfig.vaultsRootPath);
}

app.on('activate', () => {
  if (app.isReady() && !workspaceWindow) createMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

if (!relaunchWithGpuEnvironment()) {
  applyGraphicsSwitches();
  declareLocalFileScheme();
  void startApp();
}
