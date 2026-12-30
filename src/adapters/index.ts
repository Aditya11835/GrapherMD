// Selects the active platform adapters (Electron for v0.1.0) and exports them to the rest of the app.
// Also exposes JSON read and write helpers bound to the active file system.

import type { CloudAccountAdapter } from './CloudAccount';
import type { FileSystemAdapter } from './FileSystemAdapter';
import type { PlatformShell } from './PlatformShell';
import { electronCloudAccount } from './electron/electronCloudAccount';
import { electronFsAdapter } from './electron/electronFsAdapter';
import { electronShell } from './electron/electronShell';
import { readJsonFile as readJsonWith, writeJsonFile as writeJsonWith } from './jsonFiles';

export type { CloudAccount, CloudAccountAdapter, CloudRequest, CloudResponse } from './CloudAccount';
export type { AttachmentPickerKind, FileSystemAdapter, SyncFileEntry, VaultFileEntry } from './FileSystemAdapter';
export type { PlatformShell, TitleBarColors, Unsubscribe, VaultRelocationRequest, WindowFrameState } from './PlatformShell';

// v0.1.0 ships the desktop target only; web and Capacitor adapters slot in here later.
export const fileSystem: FileSystemAdapter = electronFsAdapter;
export const platformShell: PlatformShell = electronShell;
export const cloudAccount: CloudAccountAdapter = electronCloudAccount;

export const readJsonFile = (filePath: string) => readJsonWith(fileSystem, filePath);
export const writeJsonFile = (filePath: string, value: unknown) => writeJsonWith(fileSystem, filePath, value);
