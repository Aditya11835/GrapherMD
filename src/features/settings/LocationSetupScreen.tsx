// First-run screen where the user chooses where vaults are stored.

import { useEffect, useState } from 'react';
import { fileSystem } from '../../adapters';
import { Button, FolderIcon } from '../../components';
import { BIN_RETENTION_DAYS } from '../../core/bin';
import { chooseVaultsLocation } from '../vault';
import './settings.css';

export function LocationSetupScreen() {
  const [defaultPath, setDefaultPath] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    const loadDefaultPath = async () => setDefaultPath(await fileSystem.getDefaultVaultsRootPath());
    void loadDefaultPath();
  }, []);

  const applyLocation = async (vaultsRootPath: string) => {
    setIsWorking(true);
    setErrorMessage('');
    try {
      await chooseVaultsLocation(vaultsRootPath);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not use that folder.');
      setIsWorking(false);
    }
  };

  const chooseAnotherFolder = async () => {
    const pickedPath = await fileSystem.pickDirectory();
    if (pickedPath) await applyLocation(pickedPath);
  };

  return (
    <section className="welcome" aria-labelledby="location-title">
      <h1 id="location-title" className="welcome__title">Choose where your vaults live</h1>
      <p className="welcome__lead">
        Every vault is a folder inside this location, and deleted pages wait in its Bin for {BIN_RETENTION_DAYS} days.
        You can move everything somewhere else later in Settings.
      </p>
      {defaultPath && (
        <p className="location-path" title={defaultPath}>
          <FolderIcon />
          <span>{defaultPath}</span>
        </p>
      )}
      {errorMessage && <p className="vault-form__error" role="alert">{errorMessage}</p>}
      <div className="location-actions">
        <Button variant="primary" disabled={!defaultPath || isWorking} onClick={() => defaultPath && applyLocation(defaultPath)}>
          Use this folder
        </Button>
        <Button disabled={isWorking} onClick={chooseAnotherFolder}>Choose another folder</Button>
      </div>
    </section>
  );
}
