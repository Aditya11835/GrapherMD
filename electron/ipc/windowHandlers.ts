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
import { IpcChannel } from './channels';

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
  window.webContents.on('context-menu', (_event, params) => {
    const hasSelection = params.selectionText.trim().length > 0;
    if (!params.isEditable && !hasSelection) return;
    Menu.buildFromTemplate(buildContextMenuTemplate(params)).popup({ window });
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
  window.on('enter-full-screen', () => window.webContents.send(IpcChannel.fullScreenChanged, true));
  window.on('leave-full-screen', () => window.webContents.send(IpcChannel.fullScreenChanged, false));
}

function attachNavigationGuard(window: BrowserWindow, appUrl: string): void {
  window.webContents.on('will-navigate', (event, targetUrl) => {
    if (targetUrl.startsWith(appUrl)) return;
    event.preventDefault();
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
}

export function attachWindowBehavior(window: BrowserWindow, appUrl: string): void {
  attachContextMenu(window);
  attachCloseGuard(window);
  attachKeyboardShortcuts(window);
  attachNavigationGuard(window, appUrl);
}

export function registerWindowHandlers(): void {
  ipcMain.handle(IpcChannel.toggleFullScreen, (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return false;
    window.setFullScreen(!window.isFullScreen());
    return window.isFullScreen();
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
