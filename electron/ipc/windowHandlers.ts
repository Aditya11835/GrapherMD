// Window behavior wired in the main process: context menu, unsaved-changes close guard, F11 and
// devtools shortcuts, frame state events (maximized, full screen), title bar overlay colors,
// and the navigation guard that sends web links to the system browser.

import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  shell,
  type ContextMenuParams,
  type IpcMainEvent,
  type MenuItemConstructorOptions,
} from 'electron';
import type { TitleBarColors, WindowFrameState } from '../../src/adapters/PlatformShell';
import { IpcChannel } from './channels';

const CSS_HEX_COLOR = /^#[0-9a-f]{6}$/i;

function isTitleBarColors(value: unknown): value is TitleBarColors {
  if (typeof value !== 'object' || value === null) return false;
  const { background, symbols } = value as Record<string, unknown>;
  return typeof background === 'string' && typeof symbols === 'string' && CSS_HEX_COLOR.test(background) && CSS_HEX_COLOR.test(symbols);
}

interface WindowCloseState {
  hasUnsavedChanges: boolean;
  isCloseConfirmed: boolean;
}

const closeStateByWindowId = new Map<number, WindowCloseState>();

function closeStateFor(window: BrowserWindow): WindowCloseState {
  const existingState = closeStateByWindowId.get(window.id);
  if (existingState) return existingState;
  const initialState: WindowCloseState = { hasUnsavedChanges: false, isCloseConfirmed: false };
  closeStateByWindowId.set(window.id, initialState);
  return initialState;
}

function windowFromEvent(event: IpcMainEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender);
}

function buildContextMenuTemplate(params: ContextMenuParams): MenuItemConstructorOptions[] {
  const { editFlags } = params;
  if (!params.isEditable) {
    return [
      { role: 'copy', enabled: editFlags.canCopy },
      { role: 'selectAll', enabled: editFlags.canSelectAll },
    ];
  }
  return [
    { role: 'undo', enabled: editFlags.canUndo },
    { role: 'redo', enabled: editFlags.canRedo },
    { type: 'separator' },
    { role: 'cut', enabled: editFlags.canCut },
    { role: 'copy', enabled: editFlags.canCopy },
    { role: 'paste', enabled: editFlags.canPaste },
    { type: 'separator' },
    { role: 'selectAll', enabled: editFlags.canSelectAll },
  ];
}

function attachContextMenu(window: BrowserWindow): void {
  let openMenu: Menu | null = null;
  window.webContents.on('context-menu', (_event, params) => {
    // Some window managers (WSLg among them) leave a native menu open when the user right-clicks
    // elsewhere, so the previous menu is closed before a new one opens.
    openMenu?.closePopup(window);
    openMenu = null;
    const hasSelection = params.selectionText.trim().length > 0;
    if (!params.isEditable && !hasSelection) return;
    const menu = Menu.buildFromTemplate(buildContextMenuTemplate(params));
    openMenu = menu;
    menu.popup({
      window,
      callback: () => {
        if (openMenu === menu) openMenu = null;
      },
    });
  });
}

function attachCloseGuard(window: BrowserWindow): void {
  window.on('close', (event) => {
    const closeState = closeStateFor(window);
    if (!closeState.hasUnsavedChanges || closeState.isCloseConfirmed) return;
    event.preventDefault();
    window.webContents.send(IpcChannel.closeRequested);
  });
  // A crashed renderer cannot answer the close prompt, so stop blocking the close button.
  window.webContents.on('render-process-gone', () => {
    closeStateFor(window).hasUnsavedChanges = false;
  });
  window.on('closed', () => closeStateByWindowId.delete(window.id));
}

function attachKeyboardShortcuts(window: BrowserWindow): void {
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      window.setFullScreen(!window.isFullScreen());
      return;
    }
    const isDevToolsShortcut = (input.control || input.meta) && input.shift && input.key.toLowerCase() === 'i';
    if (isDevToolsShortcut && !app.isPackaged) {
      event.preventDefault();
      window.webContents.toggleDevTools();
    }
  });
}

function frameStateOf(window: BrowserWindow): WindowFrameState {
  if (window.isFullScreen()) return 'fullscreen';
  return window.isMaximized() ? 'maximized' : 'normal';
}

// The renderer draws a thin window edge only when the window is neither maximized nor full screen.
function attachFrameStateEvents(window: BrowserWindow): void {
  const sendFrameState = () => window.webContents.send(IpcChannel.windowFrameStateChanged, frameStateOf(window));
  window.on('enter-full-screen', () => window.webContents.send(IpcChannel.fullScreenChanged, true));
  window.on('leave-full-screen', () => window.webContents.send(IpcChannel.fullScreenChanged, false));
  window.on('maximize', sendFrameState);
  window.on('unmaximize', sendFrameState);
  window.on('restore', sendFrameState);
  window.on('enter-full-screen', sendFrameState);
  window.on('leave-full-screen', sendFrameState);
}

function attachNavigationGuard(window: BrowserWindow, appUrl: string): void {
  window.webContents.on('will-navigate', (event, targetUrl) => {
    if (targetUrl.startsWith(appUrl)) return;
    event.preventDefault();
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(?:https?|mailto):/i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
}

export function attachWindowBehavior(window: BrowserWindow, appUrl: string): void {
  attachContextMenu(window);
  attachCloseGuard(window);
  attachKeyboardShortcuts(window);
  attachFrameStateEvents(window);
  attachNavigationGuard(window, appUrl);
}

export function registerWindowHandlers(): void {
  ipcMain.handle(IpcChannel.toggleFullScreen, (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return false;
    window.setFullScreen(!window.isFullScreen());
    return window.isFullScreen();
  });
  ipcMain.handle(IpcChannel.getWindowFrameState, (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    return window ? frameStateOf(window) : 'normal';
  });
  ipcMain.on(IpcChannel.setTitleBarColors, (event, colors: unknown) => {
    const window = windowFromEvent(event);
    if (!window || !isTitleBarColors(colors) || process.platform === 'darwin') return;
    window.setTitleBarOverlay({ color: colors.background, symbolColor: colors.symbols });
  });
  ipcMain.on(IpcChannel.setDirtyState, (event, hasUnsavedChanges: unknown) => {
    const window = windowFromEvent(event);
    if (!window) return;
    closeStateFor(window).hasUnsavedChanges = hasUnsavedChanges === true;
  });
  ipcMain.on(IpcChannel.confirmClose, (event) => {
    const window = windowFromEvent(event);
    if (!window) return;
    closeStateFor(window).isCloseConfirmed = true;
    window.close();
  });
}
