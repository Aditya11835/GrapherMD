// Platform-neutral contract for every file operation the app performs.
// Features depend on this interface only, so web and mobile storage can be added without touching them.

export interface VaultFileEntry {
  path: string;
  relativePath: string;
  name: string;
  modifiedAt: number;
}

export interface FileSystemAdapter {
  pickDirectory(): Promise<string | null>;
  listMarkdownFiles(rootPath: string): Promise<VaultFileEntry[]>;
  listDirectories(directoryPath: string): Promise<string[]>;
  readTextFile(filePath: string): Promise<string>;
  writeTextFile(filePath: string, content: string): Promise<void>;
  ensureDirectory(directoryPath: string): Promise<void>;
  movePath(fromPath: string, toPath: string): Promise<void>;
  copyPath(fromPath: string, toPath: string): Promise<void>;
  removePath(binnedPath: string): Promise<void>;
  getDefaultVaultsRootPath(): Promise<string>;
  pathExists(targetPath: string): Promise<boolean>;
  showOpenMarkdownDialog(): Promise<string | null>;
  showSaveMarkdownDialog(defaultPath: string): Promise<string | null>;
}
