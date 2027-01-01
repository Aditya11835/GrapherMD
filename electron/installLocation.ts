// Keeps vaults out of the folder the app is installed in. Installers replace that folder on update
// and uninstallers delete it, which would take any vaults inside with it.

import { app, dialog, type BrowserWindow } from 'electron';
import path from 'node:path';
import { isInsideRoot } from './ipc/pathAccess';

// Only packaged builds have an install folder; in development the executable is Electron's own.
function installFolderPath(): string | null {
  if (!app.isPackaged) return null;
  const executableFolder = path.dirname(app.getPath('exe'));
  // On macOS the executable sits in GrapherMD.app/Contents/MacOS, and the whole bundle is replaced.
  return process.platform === 'darwin' ? path.resolve(executableFolder, '..', '..') : executableFolder;
}

export function isInsideInstallFolder(folderPath: string): boolean {
  const installFolder = installFolderPath();
  return installFolder !== null && isInsideRoot(path.resolve(installFolder), path.resolve(folderPath));
}

export async function explainInstallFolderRefusal(parentWindow: BrowserWindow): Promise<void> {
  await dialog.showMessageBox(parentWindow, {
    type: 'warning',
    title: 'Choose another folder',
    message: 'Vaults cannot be kept in the folder GrapherMD is installed in.',
    detail: 'Updating or uninstalling GrapherMD replaces or deletes that folder, along with anything inside it. Choose a folder somewhere else, such as in your Documents folder.',
  });
}

// For vaults that were put there before this check existed.
export function warnIfVaultsInInstallFolder(parentWindow: BrowserWindow, vaultsRootPath: string | null): void {
  if (!vaultsRootPath || !isInsideInstallFolder(vaultsRootPath)) return;
  void dialog.showMessageBox(parentWindow, {
    type: 'warning',
    title: 'Move your vaults',
    message: 'Your vaults are inside the folder GrapherMD is installed in.',
    detail: `Updating or uninstalling GrapherMD replaces or deletes that folder, which would delete your vaults. Move them somewhere else in Settings > Files > Vault location.\n\nCurrent location: ${vaultsRootPath}`,
  });
}
