// Settings dialog: shows the vaults location and lets the user move all vaults to a new folder.

import { useState } from 'react';
import { fileSystem } from '../../adapters';
import { Button, ConfirmDialog, Dialog, DialogActions, FolderIcon } from '../../components';
import { notify, notifyError } from '../notifications';
import { useRegisteredVaults, useVaultsRootPath } from '../vault';
import { relocateVaults } from './relocateVaults';
import './settings.css';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsDialog({ isOpen, onClose }: SettingsDialogProps) {
  const vaultsRootPath = useVaultsRootPath();
  const vaultCount = useRegisteredVaults().length;
  const [pendingRootPath, setPendingRootPath] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  const pickNewLocation = async () => {
    const pickedPath = await fileSystem.pickDirectory();
    if (pickedPath && pickedPath !== vaultsRootPath) setPendingRootPath(pickedPath);
  };

  const confirmMove = async () => {
    const targetPath = pendingRootPath;
    setPendingRootPath(null);
    if (!targetPath) return;
    setIsMoving(true);
    try {
      await relocateVaults(targetPath);
      notify(`Moved your vaults to ${targetPath}.`);
    } catch (error) {
      notifyError(error, 'Could not move your vaults, so they were left where they were.');
    } finally {
      setIsMoving(false);
    }
  };

  const vaultLabel = vaultCount === 1 ? '1 vault' : `${vaultCount} vaults`;

  return (
    <Dialog isOpen={isOpen} title="Settings" onClose={onClose}>
      <section className="settings-section" aria-labelledby="vaults-location-heading">
        <h3 id="vaults-location-heading" className="settings-section__title">Vaults location</h3>
        <p className="location-path" title={vaultsRootPath ?? undefined}>
          <FolderIcon />
          <span>{vaultsRootPath ?? 'Not chosen yet'}</span>
        </p>
        <p className="settings-section__hint">
          {isMoving ? 'Moving your vaults. Keep the app open until this finishes.' : `Holds ${vaultLabel} and the Bin.`}
        </p>
        <div>
          <Button disabled={isMoving || !vaultsRootPath} onClick={pickNewLocation}>Change location</Button>
        </div>
      </section>
      <DialogActions>
        <Button variant="primary" onClick={onClose} disabled={isMoving}>Done</Button>
      </DialogActions>
      <ConfirmDialog
        isOpen={pendingRootPath !== null}
        title="Move your vaults?"
        description={`All ${vaultLabel} and the Bin move to ${pendingRootPath ?? ''}. Moving to another drive copies everything first, which can take a while.`}
        confirmLabel="Move vaults"
        onConfirm={confirmMove}
        onCancel={() => setPendingRootPath(null)}
      />
    </Dialog>
  );
}
