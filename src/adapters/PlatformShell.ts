// Platform-neutral contract for window and app-shell services: full screen, frame state, title bar
// colors, the unsaved-changes close handshake, reading, writing and watching the app config, the
// settings window (opening it, and handing a vault move from it to the workspace), and opening an
// attached file in the system's default app.

import type { AppConfig } from '../core/appConfig';

export type Unsubscribe = () => void;

export type WindowFrameState = 'normal' | 'maximized' | 'fullscreen';

export interface TitleBarColors {
  background: string;
  symbols: string;
}

// A vault move asked for in the settings window, carried out by the workspace window.
export interface VaultRelocationRequest {
  requestId: number;
  targetPath: string;
}

export interface PlatformShell {
  readonly platform: string;
  toggleFullScreen(): Promise<boolean>;
  onFullScreenChange(listener: (isFullScreen: boolean) => void): Unsubscribe;
  getWindowFrameState(): Promise<WindowFrameState>;
  onWindowFrameStateChange(listener: (frameState: WindowFrameState) => void): Unsubscribe;
  setTitleBarColors(colors: TitleBarColors): void;
  setDirtyState(hasUnsavedChanges: boolean): void;
  onCloseRequested(listener: () => void): Unsubscribe;
  confirmClose(): void;
  readAppConfig(): Promise<AppConfig>;
  writeAppConfig(config: AppConfig): Promise<void>;
  onAppConfigChange(listener: (config: AppConfig) => void): Unsubscribe;
  openSettingsWindow(): void;
  requestVaultRelocation(targetPath: string): Promise<void>;
  onVaultRelocationRequested(listener: (request: VaultRelocationRequest) => void): Unsubscribe;
  finishVaultRelocation(requestId: number, errorMessage: string | null): void;
  // Programs are shown in their folder instead of being run.
  openFileExternally(filePath: string): Promise<void>;
}
