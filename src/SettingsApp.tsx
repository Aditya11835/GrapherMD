// Shell of the settings window: the settings themselves plus the app's right-click menu, so text
// fields such as search offer cut, copy, and paste as they do in the workspace.

import { ContextMenu } from './features/context-menu';
import { SettingsWindow } from './features/settings';

export function SettingsApp() {
  return (
    <>
      <SettingsWindow />
      <ContextMenu />
    </>
  );
}
