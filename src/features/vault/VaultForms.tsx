// Forms to create a vault (optionally importing a copy of a folder) and to rename a vault.

import { useState, type FormEvent } from 'react';
import { fileSystem } from '../../adapters';
import { Button, DialogActions, FolderIcon, TextField } from '../../components';
import { getBaseName } from '../../core/paths';
import { createVault, renameVault } from './vaultLifecycle';

interface FormCallbacks {
  onDone?: () => void;
  onCancel?: () => void;
}

function errorMessageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export function AddVaultForm({ onDone, onCancel }: FormCallbacks) {
  const [vaultName, setVaultName] = useState('');
  const [importSourcePath, setImportSourcePath] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const chooseImportFolder = async () => {
    const pickedPath = await fileSystem.pickDirectory();
    if (!pickedPath) return;
    setImportSourcePath(pickedPath);
    setErrorMessage('');
    if (!vaultName.trim()) setVaultName(getBaseName(pickedPath));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = vaultName.trim();
    if (!trimmedName) {
      setErrorMessage('Enter a vault name.');
      return;
    }
    setIsSubmitting(true);
    try {
      await createVault({ name: trimmedName, importSourcePath });
      onDone?.();
    } catch (error) {
      setErrorMessage(errorMessageOf(error));
      setIsSubmitting(false);
    }
  };

  return (
    <form className="vault-form" onSubmit={submit}>
      <TextField
        label="Vault name"
        value={vaultName}
        onChange={(event) => setVaultName(event.target.value)}
        placeholder="Research notes"
        autoFocus
      />
      <div className="vault-form__folder">
        <Button onClick={chooseImportFolder}>
          <FolderIcon />
          {importSourcePath ? 'Change Folder' : 'Import Folder'}
        </Button>
        {importSourcePath ? (
          <>
            <span className="vault-form__path" title={importSourcePath}>{importSourcePath}</span>
            <Button variant="quiet" onClick={() => setImportSourcePath(null)}>Clear</Button>
          </>
        ) : (
          <span className="vault-form__hint">Optional. Copies an existing folder in; the original is untouched.</span>
        )}
      </div>
      {errorMessage && <p className="vault-form__error" role="alert">{errorMessage}</p>}
      <DialogActions>
        {onCancel && <Button variant="quiet" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {importSourcePath ? 'Import vault' : 'Create vault'}
        </Button>
      </DialogActions>
    </form>
  );
}

interface RenameVaultFormProps extends FormCallbacks {
  vaultId: string;
  currentName: string;
}

export function RenameVaultForm({ vaultId, currentName, onDone, onCancel }: RenameVaultFormProps) {
  const [vaultName, setVaultName] = useState(currentName);
  const [errorMessage, setErrorMessage] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = vaultName.trim();
    if (!trimmedName) {
      setErrorMessage('Enter a vault name.');
      return;
    }
    try {
      await renameVault(vaultId, trimmedName);
      onDone?.();
    } catch (error) {
      setErrorMessage(errorMessageOf(error));
    }
  };

  return (
    <form className="vault-form" onSubmit={submit}>
      <TextField
        label="Vault name"
        value={vaultName}
        onChange={(event) => setVaultName(event.target.value)}
        onFocus={(event) => event.target.select()}
        autoFocus
      />
      {errorMessage && <p className="vault-form__error" role="alert">{errorMessage}</p>}
      <DialogActions>
        <Button variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">Rename</Button>
      </DialogActions>
    </form>
  );
}
