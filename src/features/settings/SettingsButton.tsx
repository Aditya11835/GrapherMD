// Sidebar button that opens the settings window, or brings it to the front if it is already open.

import { platformShell } from '../../adapters';
import { SettingsIcon } from '../../components';

export function SettingsButton() {
  return (
    <button type="button" className="footer-button" onClick={() => platformShell.openSettingsWindow()}>
      <SettingsIcon />
      <span>Settings</span>
    </button>
  );
}
