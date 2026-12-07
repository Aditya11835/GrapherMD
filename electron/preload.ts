import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('vaultAPI', {
  readMarkdown: (filePath: string) => ipcRenderer.invoke('fs:readMarkdown', filePath),
  writeMarkdown: (filePath: string, content: string) =>
    ipcRenderer.invoke('fs:writeMarkdown', filePath, content),
});