// Names of every IPC channel shared by the main process and the preload bridge.
// Keeping them in one constant prevents typos between ipcMain.handle and ipcRenderer.invoke.

export const IpcChannel = {
  listMarkdownFiles: 'fs:list-markdown-files',
  listDirectories: 'fs:list-directories',
  readTextFile: 'fs:read-text-file',
  writeTextFile: 'fs:write-text-file',
  ensureDirectory: 'fs:ensure-directory',
  movePath: 'fs:move-path',
  copyPath: 'fs:copy-path',
  removePath: 'fs:remove-binned-path',
  getDefaultVaultsRootPath: 'fs:get-default-vaults-root',
  pathExists: 'fs:path-exists',
  pickDirectory: 'dialog:pick-directory',
  showOpenMarkdownDialog: 'dialog:open-markdown',
  showSaveMarkdownDialog: 'dialog:save-markdown',
  readAppConfig: 'config:read',
  writeAppConfig: 'config:write',
  toggleFullScreen: 'window:toggle-fullscreen',
  fullScreenChanged: 'window:fullscreen-changed',
  getWindowFrameState: 'window:get-frame-state',
  windowFrameStateChanged: 'window:frame-state-changed',
  setTitleBarColors: 'window:set-title-bar-colors',
  setDirtyState: 'window:set-dirty-state',
  closeRequested: 'window:close-requested',
  confirmClose: 'window:confirm-close',
} as const;
