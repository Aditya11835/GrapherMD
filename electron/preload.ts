// Sandboxed preload script: the only bridge between the renderer and the main process.
// Exposes a typed `window.desktopApi` (file system, window shell, and the Google account used by
// sync) through contextBridge; each method forwards to one IPC channel.

import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { CloudAccount } from '../src/adapters/CloudAccount';
import type { VaultRelocationRequest, WindowFrameState } from '../src/adapters/PlatformShell';
import type { AppConfig } from '../src/core/appConfig';
import type { DesktopApi } from '../src/adapters/electron/desktopApiContract';
import { IpcChannel } from './ipc/channels';

function subscribe<Payload>(channel: string, listener: (payload: Payload) => void): () => void {
  const forwardPayload = (_event: IpcRendererEvent, payload: Payload) => listener(payload);
  ipcRenderer.on(channel, forwardPayload);
  return () => {
    ipcRenderer.removeListener(channel, forwardPayload);
  };
}

const desktopApi: DesktopApi = {
  fileSystem: {
    pickDirectory: () => ipcRenderer.invoke(IpcChannel.pickDirectory),
    listMarkdownFiles: (rootPath) => ipcRenderer.invoke(IpcChannel.listMarkdownFiles, rootPath),
    listDirectories: (directoryPath) => ipcRenderer.invoke(IpcChannel.listDirectories, directoryPath),
    readTextFile: (filePath) => ipcRenderer.invoke(IpcChannel.readTextFile, filePath),
    writeTextFile: (filePath, content) => ipcRenderer.invoke(IpcChannel.writeTextFile, filePath, content),
    writeBinaryFile: (filePath, bytes) => ipcRenderer.invoke(IpcChannel.writeBinaryFile, filePath, bytes),
    readBinaryFile: (filePath) => ipcRenderer.invoke(IpcChannel.readBinaryFile, filePath),
    listSyncFiles: (rootPath) => ipcRenderer.invoke(IpcChannel.listSyncFiles, rootPath),
    hashFile: (filePath) => ipcRenderer.invoke(IpcChannel.hashFile, filePath),
    getFileSize: (filePath) => ipcRenderer.invoke(IpcChannel.getFileSize, filePath),
    ensureDirectory: (directoryPath) => ipcRenderer.invoke(IpcChannel.ensureDirectory, directoryPath),
    movePath: (fromPath, toPath) => ipcRenderer.invoke(IpcChannel.movePath, fromPath, toPath),
    copyPath: (fromPath, toPath) => ipcRenderer.invoke(IpcChannel.copyPath, fromPath, toPath),
    removePath: (binnedPath) => ipcRenderer.invoke(IpcChannel.removePath, binnedPath),
    removeEmptyFolder: (folderPath) => ipcRenderer.invoke(IpcChannel.removeEmptyFolder, folderPath),
    getDefaultVaultsRootPath: () => ipcRenderer.invoke(IpcChannel.getDefaultVaultsRootPath),
    pathExists: (targetPath) => ipcRenderer.invoke(IpcChannel.pathExists, targetPath),
    showOpenMarkdownDialog: () => ipcRenderer.invoke(IpcChannel.showOpenMarkdownDialog),
    showSaveMarkdownDialog: (defaultPath) =>
      ipcRenderer.invoke(IpcChannel.showSaveMarkdownDialog, defaultPath),
    showOpenAttachmentDialog: (kind) => ipcRenderer.invoke(IpcChannel.showOpenAttachmentDialog, kind),
  },
  shell: {
    platform: process.platform,
    toggleFullScreen: () => ipcRenderer.invoke(IpcChannel.toggleFullScreen),
    onFullScreenChange: (listener) => subscribe<boolean>(IpcChannel.fullScreenChanged, listener),
    getWindowFrameState: () => ipcRenderer.invoke(IpcChannel.getWindowFrameState),
    onWindowFrameStateChange: (listener) => subscribe<WindowFrameState>(IpcChannel.windowFrameStateChanged, listener),
    setTitleBarColors: (colors) => ipcRenderer.send(IpcChannel.setTitleBarColors, colors),
    setDirtyState: (hasUnsavedChanges) => ipcRenderer.send(IpcChannel.setDirtyState, hasUnsavedChanges),
    setHasCloseTasks: (hasCloseTasks) => ipcRenderer.send(IpcChannel.setHasCloseTasks, hasCloseTasks),
    onCloseRequested: (listener) => subscribe<void>(IpcChannel.closeRequested, listener),
    confirmClose: () => ipcRenderer.send(IpcChannel.confirmClose),
    readAppConfig: () => ipcRenderer.invoke(IpcChannel.readAppConfig),
    writeAppConfig: (config) => ipcRenderer.invoke(IpcChannel.writeAppConfig, config),
    onAppConfigChange: (listener) => subscribe<AppConfig>(IpcChannel.appConfigChanged, listener),
    openSettingsWindow: (categoryId) => ipcRenderer.send(IpcChannel.openSettings, categoryId),
    onShowSettingsCategory: (listener) => subscribe<string>(IpcChannel.showSettingsCategory, listener),
    requestVaultRelocation: (targetPath) => ipcRenderer.invoke(IpcChannel.requestVaultRelocation, targetPath),
    onVaultRelocationRequested: (listener) => subscribe<VaultRelocationRequest>(IpcChannel.vaultRelocationRequested, listener),
    finishVaultRelocation: (requestId, errorMessage) =>
      ipcRenderer.send(IpcChannel.vaultRelocationFinished, { requestId, errorMessage }),
    openFileExternally: (filePath) => ipcRenderer.invoke(IpcChannel.openFileExternally, filePath),
    requestWorkspaceSync: () => ipcRenderer.send(IpcChannel.requestWorkspaceSync),
    onWorkspaceSyncRequested: (listener) => subscribe<void>(IpcChannel.workspaceSyncRequested, listener),
  },
  cloudAccount: {
    getAccount: () => ipcRenderer.invoke(IpcChannel.getCloudAccount),
    signIn: () => ipcRenderer.invoke(IpcChannel.signInToCloud),
    cancelSignIn: () => ipcRenderer.send(IpcChannel.cancelCloudSignIn),
    signOut: () => ipcRenderer.invoke(IpcChannel.signOutOfCloud),
    onAccountChange: (listener) => subscribe<CloudAccount | null>(IpcChannel.cloudAccountChanged, listener),
    request: (request) => ipcRenderer.invoke(IpcChannel.cloudRequest, request),
    getDeviceName: () => ipcRenderer.invoke(IpcChannel.getDeviceName),
  },
};

contextBridge.exposeInMainWorld('desktopApi', desktopApi);
