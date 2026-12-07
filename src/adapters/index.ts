import type { FileSystemAdapter } from './FileSystemAdapter';
import type { PlatformShell } from './PlatformShell';
import { electronFsAdapter } from './electron/electronFsAdapter';
import { electronShell } from './electron/electronShell';
import { readJsonFile as readJsonWith, writeJsonFile as writeJsonWith } from './jsonFiles';

export type { FileSystemAdapter, VaultFileEntry } from './FileSystemAdapter';
export type { PlatformShell, TitleBarColors, Unsubscribe, WindowFrameState } from './PlatformShell';

// v0.1.0 ships the desktop target only; web and Capacitor adapters slot in here later.
export const fileSystem: FileSystemAdapter = electronFsAdapter;
export const platformShell: PlatformShell = electronShell;

export const readJsonFile = (filePath: string) => readJsonWith(fileSystem, filePath);
export const writeJsonFile = (filePath: string, value: unknown) => writeJsonWith(fileSystem, filePath, value);
