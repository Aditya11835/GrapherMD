// Sidebar button that opens the settings dialog.

import { useState } from 'react';
import { SettingsIcon } from '../../components';
import { SettingsDialog } from './SettingsDialog';

export function SettingsButton() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" className="footer-button" onClick={() => setIsOpen(true)}>
        <SettingsIcon />
        <span>Settings</span>
      </button>
      <SettingsDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
