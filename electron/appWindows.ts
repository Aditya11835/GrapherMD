// Shared setup for the app's windows: the themed hidden title bar, the window icon, the secure web
// preferences, the window behaviors every window gets, and which view of the renderer a window loads
// (the workspace, or a separate view such as settings, chosen by the ?window= query).

import { BrowserWindow } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachWindowBehavior } from './ipc/windowHandlers';

const electronDistDir = path.dirname(fileURLToPath(import.meta.url));
const rendererIndexPath = path.join(electronDistDir, '../dist/index.html');
const devServerUrl = process.env.VITE_DEV_SERVER_URL;
// Vite copies public/ into dist/ when building, so development reads the icon from public/.
const windowIconPath = path.join(electronDistDir, devServerUrl ? '../public/app-icon.png' : '../dist/app-icon.png');

// Matches the dark theme canvas so resizes and the first frame never flash white.
const WINDOW_BACKGROUND_COLOR = '#1B1D1C';
// The renderer draws the title bar; these match its height and dark surface until the renderer
// sends the active theme's colors.
const TITLE_BAR_HEIGHT = 38;
const TITLE_BAR_OVERLAY = { color: '#212423', symbolColor: '#D3D8D3', height: TITLE_BAR_HEIGHT };

export type AppView = 'workspace' | 'settings';

export interface AppWindowOptions {
  view: AppView;
  // Extra ?name=value pairs for the view, such as the settings category to open at.
  viewQuery?: Record<string, string>;
  title: string;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
}

function titleBarOptions(): Electron.BrowserWindowConstructorOptions {
  if (process.platform === 'darwin') return { titleBarStyle: 'hidden', trafficLightPosition: { x: 14, y: 12 } };
  return { titleBarStyle: 'hidden', titleBarOverlay: TITLE_BAR_OVERLAY, icon: windowIconPath };
}

function loadView(window: BrowserWindow, view: AppView, viewQuery: Record<string, string>): void {
  const query: Record<string, string> = view === 'workspace' ? { ...viewQuery } : { ...viewQuery, window: view };
  if (!devServerUrl) {
    void window.loadFile(rendererIndexPath, { query });
    return;
  }
  const viewUrl = new URL(devServerUrl);
  for (const [name, value] of Object.entries(query)) viewUrl.searchParams.set(name, value);
  void window.loadURL(viewUrl.href);
}

export function createAppWindow({ view, viewQuery = {}, ...size }: AppWindowOptions): BrowserWindow {
  const window = new BrowserWindow({
    ...size,
    show: false,
    backgroundColor: WINDOW_BACKGROUND_COLOR,
    ...titleBarOptions(),
    webPreferences: {
      preload: path.join(electronDistDir, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });
  attachWindowBehavior(window, devServerUrl ?? pathToFileURL(rendererIndexPath).href);
  window.once('ready-to-show', () => window.show());
  loadView(window, view, viewQuery);
  return window;
}
