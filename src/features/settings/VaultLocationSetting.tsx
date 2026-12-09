// Control for the vault location setting: shows the current folder and moves every vault and the
// Bin to a new one. The move runs in the workspace window, which owns the open pages.

import { useEffect, useState } from 'react';
import { fileSystem, platformShell } from '../../adapters';
import { Button, ConfirmDialog, FolderIcon } from '../../components';

type MoveStatus = { kind: 'idle' } | { kind: 'moving' } | { kind: 'moved'; targetPath: string } | { kind: 'failed'; message: string };

function useVaultsRootPath(): string | null {
  const [vaultsRootPath, setVaultsRootPath] = useState<string | null>(null);
  useEffect(() => {
    let isCurrent = true;
    void platformShell.readAppConfig().then((config) => isCurrent && setVaultsRootPath(config.vaultsRootPath));
    const unsubscribe = platformShell.onAppConfigChange((config) => setVaultsRootPath(config.vaultsRootPath));
    return () => {
      isCurrent = false;
      unsubscribe();
    };
  }, []);
  return vaultsRootPath;
}

function statusText(status: MoveStatus): string | null {
  if (status.kind === 'moving') return 'Moving your vaults. Keep the app open until this finishes.';
  if (status.kind === 'moved') return `Moved your vaults to ${status.targetPath}.`;
  if (status.kind === 'failed') return `${status.message} Your vaults were left where they were.`;
  return null;
}

export function VaultLocationSetting() {
  const vaultsRootPath = useVaultsRootPath();
  const [pendingRootPath, setPendingRootPath] = useState<string | null>(null);
  const [moveStatus, setMoveStatus] = useState<MoveStatus>({ kind: 'idle' });
  const isMoving = moveStatus.kind === 'moving';

  const pickNewLocation = async () => {
    const pickedPath = await fileSystem.pickDirectory();
    if (pickedPath && pickedPath !== vaultsRootPath) setPendingRootPath(pickedPath);
  };

  const confirmMove = async () => {
    const targetPath = pendingRootPath;
    setPendingRootPath(null);
    if (!targetPath) return;
    setMoveStatus({ kind: 'moving' });
    try {
      await platformShell.requestVaultRelocation(targetPath);
      setMoveStatus({ kind: 'moved', targetPath });
    } catch (error) {
      setMoveStatus({ kind: 'failed', message: error instanceof Error ? error.message : 'Could not move your vaults.' });
    }
  };

  const message = statusText(moveStatus);
  return (
    <div className="vault-location">
      <div className="vault-location__row">
        <p className="location-path" title={vaultsRootPath ?? undefined}>
          <FolderIcon />
          <span>{vaultsRootPath ?? 'Not chosen yet'}</span>
        </p>
        <Button disabled={isMoving || !vaultsRootPath} onClick={pickNewLocation}>Change</Button>
      </div>
      {message && (
        <p className="vault-location__status" role={moveStatus.kind === 'failed' ? 'alert' : 'status'} data-kind={moveStatus.kind}>
          {message}
        </p>
      )}
      <ConfirmDialog
        isOpen={pendingRootPath !== null}
        title="Move your vaults?"
        description={`Every vault and the Bin move to ${pendingRootPath ?? ''}. Moving to another drive copies everything first, which can take a while.`}
        confirmLabel="Move vaults"
        onConfirm={confirmMove}
        onCancel={() => setPendingRootPath(null)}
      />
    </div>
  );
}
