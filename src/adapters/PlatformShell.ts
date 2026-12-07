import type { AppConfig } from '../core/appConfig';

export type Unsubscribe = () => void;

export type WindowFrameState = 'normal' | 'maximized' | 'fullscreen';

export interface TitleBarColors {
  background: string;
  symbols: string;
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
}
