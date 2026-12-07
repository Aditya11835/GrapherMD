// PlatformShell implementation for the desktop app, backed by the preload bridge.

import type { PlatformShell } from '../PlatformShell';
import { callDesktopApi, getDesktopApi } from './getDesktopApi';

const bridge = () => getDesktopApi().shell;

export const electronShell: PlatformShell = {
  get platform() {
    return bridge().platform;
  },
  toggleFullScreen: () => callDesktopApi(() => bridge().toggleFullScreen()),
  onFullScreenChange: (listener) => bridge().onFullScreenChange(listener),
  getWindowFrameState: () => callDesktopApi(() => bridge().getWindowFrameState()),
  onWindowFrameStateChange: (listener) => bridge().onWindowFrameStateChange(listener),
  setTitleBarColors: (colors) => bridge().setTitleBarColors(colors),
  setDirtyState: (hasUnsavedChanges) => bridge().setDirtyState(hasUnsavedChanges),
  onCloseRequested: (listener) => bridge().onCloseRequested(listener),
  confirmClose: () => bridge().confirmClose(),
  readAppConfig: () => callDesktopApi(() => bridge().readAppConfig()),
  writeAppConfig: (config) => callDesktopApi(() => bridge().writeAppConfig(config)),
};
