import { app, BrowserWindow, Menu } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadAppConfig } from './ipc/appConfigStore';
import { registerDialogHandlers } from './ipc/dialogHandlers';
import { registerFsHandlers } from './ipc/fsHandlers';
import { attachWindowBehavior, registerWindowHandlers } from './ipc/windowHandlers';

const electronDistDir = path.dirname(fileURLToPath(import.meta.url));
const rendererIndexPath = path.join(electronDistDir, '../dist/index.html');
const devServerUrl = process.env.VITE_DEV_SERVER_URL;

// Matches the dark theme canvas so resizes and the first frame never flash white.
const WINDOW_BACKGROUND_COLOR = '#1B1D1C';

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
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 720,
    minHeight: 480,
    show: false,
    title: 'Markdown Editor',
    backgroundColor: WINDOW_BACKGROUND_COLOR,
    webPreferences: {
      preload: path.join(electronDistDir, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  const appUrl = devServerUrl ?? pathToFileURL(rendererIndexPath).href;
  attachWindowBehavior(mainWindow, appUrl);
  mainWindow.once('ready-to-show', () => mainWindow.show());

  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl);
    return;
  }
  void mainWindow.loadFile(rendererIndexPath);
}

async function startApp(): Promise<void> {
  await app.whenReady();
  installApplicationMenu();
  registerFsHandlers();
  registerDialogHandlers();
  registerWindowHandlers();
  await loadAppConfig();
  createMainWindow();
}

app.on('activate', () => {
  if (app.isReady() && BrowserWindow.getAllWindows().length === 0) createMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

void startApp();
