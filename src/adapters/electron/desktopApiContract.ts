// Type of `window.desktopApi`, the object the Electron preload exposes.
// Shared by the preload (which implements it) and the renderer adapters (which call it).

import type { CloudAccountAdapter } from '../CloudAccount';
import type { FileSystemAdapter } from '../FileSystemAdapter';
import type { PlatformShell } from '../PlatformShell';

// Shape exposed by electron/preload.ts on window.desktopApi. Type-only so both sides share it.
// File URLs are built in the renderer (see localFileUrl.ts), so the bridge has no method for them.
export interface DesktopApi {
  fileSystem: Omit<FileSystemAdapter, 'getFileUrl'>;
  shell: PlatformShell;
  cloudAccount: CloudAccountAdapter;
}
