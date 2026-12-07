import type { AppConfig } from '../core/appConfig';

export type Unsubscribe = () => void;

export interface PlatformShell {
  readonly platform: string;
  toggleFullScreen(): Promise<boolean>;
  onFullScreenChange(listener: (isFullScreen: boolean) => void): Unsubscribe;
  setDirtyState(hasUnsavedChanges: boolean): void;
  onCloseRequested(listener: () => void): Unsubscribe;
  confirmClose(): void;
  readAppConfig(): Promise<AppConfig>;
  writeAppConfig(config: AppConfig): Promise<void>;
}
