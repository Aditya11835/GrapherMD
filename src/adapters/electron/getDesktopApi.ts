// Access to the preload bridge with a clear error when it is missing.
// Also strips Electron's generic prefix from main-process errors so UI messages read cleanly.

import type { DesktopApi } from './desktopApiContract';

declare global {
  interface Window {
    desktopApi?: DesktopApi;
  }
}

export function getDesktopApi(): DesktopApi {
  if (!window.desktopApi) {
    throw new Error('The desktop bridge is unavailable. Start the app through Electron.');
  }
  return window.desktopApi;
}

const IPC_ERROR_PREFIX = /^Error invoking remote method '[^']+': (?:Error: )?/;

// ipcRenderer.invoke wraps main-process errors in a generic prefix; strip it for UI messages.
export async function callDesktopApi<Result>(invokeBridge: () => Promise<Result>): Promise<Result> {
  try {
    return await invokeBridge();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(message.replace(IPC_ERROR_PREFIX, ''));
  }
}
