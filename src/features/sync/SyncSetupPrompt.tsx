// The card in the bottom-right corner that suggests setting up sync while no Google account is
// signed in. Set up sync opens Settings at Sync; closing it hides it until the app opens again.

import { useState } from 'react';
import { platformShell } from '../../adapters';
import { Button, CloseIcon, CloudIcon, IconButton } from '../../components';
import { useVaultStatus } from '../vault';
import { useCloudAccount } from './cloudAccountStore';
import './sync.css';

export const SYNC_SETTINGS_CATEGORY_ID = 'sync';

export function SyncSetupPrompt() {
  const account = useCloudAccount();
  const isVaultReady = useVaultStatus() === 'ready';
  const [isDismissed, setIsDismissed] = useState(false);
  if (account !== null || !isVaultReady || isDismissed) return null;

  const setUpSync = () => {
    setIsDismissed(true);
    platformShell.openSettingsWindow(SYNC_SETTINGS_CATEGORY_ID);
  };

  return (
    <aside className="sync-prompt" aria-labelledby="sync-prompt-title">
      <CloudIcon className="sync-prompt__icon" />
      <div className="sync-prompt__text">
        <h2 id="sync-prompt-title" className="sync-prompt__title">Sync is not set up</h2>
        <p className="sync-prompt__description">Back up your vaults and keep them in step across your devices with Google Drive.</p>
        <Button variant="primary" onClick={setUpSync}>
          Set up sync
        </Button>
      </div>
      <IconButton label="Close" className="sync-prompt__close" onClick={() => setIsDismissed(true)}>
        <CloseIcon />
      </IconButton>
    </aside>
  );
}
