// IPC for the settings window: opening it, and relaying a vault relocation from it to the workspace
// window, which owns the open tabs and vault state and so performs the move itself.

import { ipcMain, type BrowserWindow } from 'electron';
import type { VaultRelocationRequest } from '../../src/adapters/PlatformShell';
import { openSettingsWindow } from '../settingsWindow';
import { IpcChannel } from './channels';

interface PendingRelocation {
  resolve: () => void;
  reject: (error: Error) => void;
}

const pendingRelocations = new Map<number, PendingRelocation>();
let nextRequestId = 1;

function isRelocationResult(value: unknown): value is { requestId: number; errorMessage: string | null } {
  if (typeof value !== 'object' || value === null) return false;
  const { requestId, errorMessage } = value as Record<string, unknown>;
  return typeof requestId === 'number' && (errorMessage === null || typeof errorMessage === 'string');
}

function requestRelocation(workspaceWindow: BrowserWindow, targetPath: string): Promise<void> {
  const request: VaultRelocationRequest = { requestId: nextRequestId, targetPath };
  nextRequestId += 1;
  return new Promise((resolve, reject) => {
    pendingRelocations.set(request.requestId, { resolve, reject });
    workspaceWindow.webContents.send(IpcChannel.vaultRelocationRequested, request);
  });
}

export function registerSettingsHandlers(getWorkspaceWindow: () => BrowserWindow | null): void {
  ipcMain.on(IpcChannel.openSettings, () => openSettingsWindow());
  ipcMain.handle(IpcChannel.requestVaultRelocation, (_event, targetPath: unknown) => {
    if (typeof targetPath !== 'string' || targetPath.length === 0) throw new Error('Choose a folder for your vaults.');
    const workspaceWindow = getWorkspaceWindow();
    if (!workspaceWindow) throw new Error('Open the main window to move your vaults.');
    return requestRelocation(workspaceWindow, targetPath);
  });
  ipcMain.on(IpcChannel.vaultRelocationFinished, (event, result: unknown) => {
    // Only the workspace window performs moves, so only it may report one finished.
    if (event.sender !== getWorkspaceWindow()?.webContents || !isRelocationResult(result)) return;
    const pendingRelocation = pendingRelocations.get(result.requestId);
    if (!pendingRelocation) return;
    pendingRelocations.delete(result.requestId);
    if (result.errorMessage === null) pendingRelocation.resolve();
    else pendingRelocation.reject(new Error(result.errorMessage));
  });
}
