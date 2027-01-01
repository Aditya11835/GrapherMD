// Turns the flat list of the app's Drive files into the sync folder layout: the GrapherMD folder,
// its shared sync settings file, one folder per vault, and each vault's files and folders by vault-relative path. Names that could
// not be a local file name (empty, "..", or holding a slash) are skipped, never written to disk.

import { FOLDER_MIME_TYPE, uploadingDeviceOf, type DriveFile } from './driveClient';
import type { RemoteFile } from './syncPlan';

export const SYNC_FOLDER_NAME = 'GrapherMD';
export const SETTINGS_FILE_NAME = 'sync-settings.json';

export interface RemoteVaultTree {
  folderId: string;
  // Vault-relative folder path ("" for the vault folder itself) to Drive folder id.
  folderIds: Map<string, string>;
  files: Map<string, RemoteFile>;
}

export interface RemoteSyncFolder {
  rootId: string;
  settingsFileId: string | null;
  vaults: Map<string, RemoteVaultTree>;
}

const isUsableName = (name: string) => name.length > 0 && name !== '.' && name !== '..' && !/[/\\]/.test(name);

function childrenByParent(files: DriveFile[]): Map<string, DriveFile[]> {
  const children = new Map<string, DriveFile[]>();
  for (const file of files) {
    for (const parentId of file.parents) children.set(parentId, [...(children.get(parentId) ?? []), file]);
  }
  return children;
}

// The sync folder is the app's GrapherMD folder whose parent is not one of the app's own folders,
// which with the drive.file scope means it sits in the top level of My Drive.
function findRootFolder(files: DriveFile[]): DriveFile | null {
  const appFileIds = new Set(files.map((file) => file.id));
  return files.find((file) => file.mimeType === FOLDER_MIME_TYPE && file.name === SYNC_FOLDER_NAME && !file.parents.some((parentId) => appFileIds.has(parentId))) ?? null;
}

// Drive allows two files with one name in a folder; the first one listed is used.
function collectTree(folderId: string, folderPath: string, children: Map<string, DriveFile[]>, tree: RemoteVaultTree): void {
  const seenNames = new Set<string>();
  for (const child of children.get(folderId) ?? []) {
    if (!isUsableName(child.name) || seenNames.has(child.name)) continue;
    seenNames.add(child.name);
    const childPath = folderPath ? `${folderPath}/${child.name}` : child.name;
    if (child.mimeType === FOLDER_MIME_TYPE) {
      tree.folderIds.set(childPath, child.id);
      collectTree(child.id, childPath, children, tree);
    } else if (child.md5Checksum) {
      tree.files.set(childPath, { id: child.id, md5: child.md5Checksum, deviceName: uploadingDeviceOf(child) });
    }
  }
}

export function readSyncFolder(files: DriveFile[]): RemoteSyncFolder | null {
  const root = findRootFolder(files);
  if (!root) return null;
  const children = childrenByParent(files);
  const rootChildren = children.get(root.id) ?? [];
  const settingsFile = rootChildren.find((file) => file.mimeType !== FOLDER_MIME_TYPE && file.name === SETTINGS_FILE_NAME);
  const vaults = new Map<string, RemoteVaultTree>();
  for (const vaultFolder of rootChildren) {
    if (vaultFolder.mimeType !== FOLDER_MIME_TYPE || !isUsableName(vaultFolder.name) || vaults.has(vaultFolder.name)) continue;
    const tree: RemoteVaultTree = { folderId: vaultFolder.id, folderIds: new Map([['', vaultFolder.id]]), files: new Map() };
    collectTree(vaultFolder.id, '', children, tree);
    vaults.set(vaultFolder.name, tree);
  }
  return { rootId: root.id, settingsFileId: settingsFile?.id ?? null, vaults };
}
