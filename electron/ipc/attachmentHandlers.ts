// Main-process support for attached files: the graphermd-file:// scheme that shows vault images in the
// page (only for paths the renderer may read anyway), and opening a file in the system's default app.
// The scheme must be declared before the app is ready; its handler and the IPC handler after.

import { ipcMain, net, protocol, shell } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { filePathFromLocalUrl, LOCAL_FILE_SCHEME } from '../../src/adapters/electron/localFileUrl';
import { IpcChannel } from './channels';
import { resolveAllowedPath } from './pathAccess';

// Opening one of these would run it, and a vault can hold files from anywhere; they are shown in
// their folder instead.
const PROGRAM_EXTENSIONS = new Set([
  '.app', '.appimage', '.bat', '.cmd', '.com', '.command', '.cpl', '.desktop', '.exe', '.hta', '.jar', '.js',
  '.jse', '.lnk', '.msc', '.msi', '.msp', '.pif', '.ps1', '.reg', '.run', '.scr', '.sh', '.url', '.vbe', '.vbs', '.ws', '.wsf',
]);

export function declareLocalFileScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: LOCAL_FILE_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
}

async function serveLocalFile(request: Request): Promise<Response> {
  try {
    const filePath = resolveAllowedPath(filePathFromLocalUrl(request.url));
    return await net.fetch(pathToFileURL(filePath).href);
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

async function openFileExternally(rawPath: unknown): Promise<void> {
  const filePath = resolveAllowedPath(rawPath);
  if (PROGRAM_EXTENSIONS.has(path.extname(filePath).toLowerCase())) {
    shell.showItemInFolder(filePath);
    return;
  }
  const errorMessage = await shell.openPath(filePath);
  if (errorMessage) throw new Error(errorMessage);
}

export function registerAttachmentHandlers(): void {
  protocol.handle(LOCAL_FILE_SCHEME, serveLocalFile);
  ipcMain.handle(IpcChannel.openFileExternally, (_event, filePath: unknown) => openFileExternally(filePath));
}
