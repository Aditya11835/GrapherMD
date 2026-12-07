// Type of `window.desktopApi`, the object the Electron preload exposes.
// Shared by the preload (which implements it) and the renderer adapters (which call it).

import type { FileSystemAdapter } from '../FileSystemAdapter';
import type { PlatformShell } from '../PlatformShell';

// Shape exposed by electron/preload.ts on window.desktopApi. Type-only so both sides share it.
export interface DesktopApi {
  fileSystem: FileSystemAdapter;
  shell: PlatformShell;
}
