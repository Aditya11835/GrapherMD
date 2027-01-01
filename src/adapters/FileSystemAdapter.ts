// Platform-neutral contract for every file operation the app performs, including the attachment
// picker and the URL a stored image is shown from. Features depend on this interface only, so web and
// mobile storage can be added without touching them.

export interface VaultFileEntry {
  path: string;
  relativePath: string;
  name: string;
  modifiedAt: number;
}

// A file as sync sees it: its path inside the vault, size in bytes, and last change time.
export interface SyncFileEntry {
  relativePath: string;
  size: number;
  modifiedAt: number;
}

// Images limits the picker to image files; file accepts anything.
export type AttachmentPickerKind = 'image' | 'file';

export interface FileSystemAdapter {
  pickDirectory(): Promise<string | null>;
  listMarkdownFiles(rootPath: string): Promise<VaultFileEntry[]>;
  listDirectories(directoryPath: string): Promise<string[]>;
  readTextFile(filePath: string): Promise<string>;
  writeTextFile(filePath: string, content: string): Promise<void>;
  writeBinaryFile(filePath: string, bytes: Uint8Array): Promise<void>;
  readBinaryFile(filePath: string): Promise<Uint8Array>;
  // Every visible file in the folder and its subfolders; hidden (dot) entries are left out.
  listSyncFiles(rootPath: string): Promise<SyncFileEntry[]>;
  // MD5 as lower-case hex, the checksum Google Drive reports for its files.
  hashFile(filePath: string): Promise<string>;
  // Null when nothing is there.
  getFileSize(filePath: string): Promise<number | null>;
  // A URL an <img> can load the file from.
  getFileUrl(filePath: string): Promise<string>;
  ensureDirectory(directoryPath: string): Promise<void>;
  movePath(fromPath: string, toPath: string): Promise<void>;
  copyPath(fromPath: string, toPath: string): Promise<void>;
  removePath(binnedPath: string): Promise<void>;
  // Removes a folder only if it is empty; returns false, changing nothing, when it is not.
  removeEmptyFolder(folderPath: string): Promise<boolean>;
  getDefaultVaultsRootPath(): Promise<string>;
  pathExists(targetPath: string): Promise<boolean>;
  showOpenMarkdownDialog(): Promise<string | null>;
  showSaveMarkdownDialog(defaultPath: string): Promise<string | null>;
  showOpenAttachmentDialog(kind: AttachmentPickerKind): Promise<string[]>;
}
