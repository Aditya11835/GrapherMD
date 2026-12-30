// Platform-neutral contract for window and app-shell services: full screen, frame state, title bar
// colors, the close handshake (unsaved changes, and work such as a final sync), reading, writing and
// watching the app config, the settings window (opening it at a category, and handing a vault move
// or a sync from it to the workspace), and opening an attached file in the system's default app.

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
  // While true, closing the window waits for the renderer (for example, to sync first).
  setHasCloseTasks(hasCloseTasks: boolean): void;
  onCloseRequested(listener: () => void): Unsubscribe;
  confirmClose(): void;
  readAppConfig(): Promise<AppConfig>;
  writeAppConfig(config: AppConfig): Promise<void>;
  onAppConfigChange(listener: (config: AppConfig) => void): Unsubscribe;
  openSettingsWindow(categoryId?: string): void;
  onShowSettingsCategory(listener: (categoryId: string) => void): Unsubscribe;
  requestVaultRelocation(targetPath: string): Promise<void>;
  onVaultRelocationRequested(listener: (request: VaultRelocationRequest) => void): Unsubscribe;
  finishVaultRelocation(requestId: number, errorMessage: string | null): void;
  // Asks the workspace window, which owns the vaults and open pages, to sync now.
  requestWorkspaceSync(): void;
  onWorkspaceSyncRequested(listener: () => void): Unsubscribe;
  // Programs are shown in their folder instead of being run.
  openFileExternally(filePath: string): Promise<void>;
}
