// Vault menu at the top of the sidebar: switch, add, rename, and move vaults to the Bin.

import { useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon, Dialog, IconButton, PencilIcon, PlusIcon, TrashIcon } from '../../components';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { AddVaultForm, RenameVaultForm } from './VaultForms';
import { refreshVaultList } from './vaultSession';
import { useActiveVault, useRegisteredVaults } from './vaultStore';
import './vault.css';

const VAULT_MENU_ID = 'vault-switcher-menu';

type VaultDialogState = { kind: 'add' } | { kind: 'rename'; vault: VaultRegistryEntry } | null;

interface VaultSwitcherProps {
  onSwitchVault: (vaultId: string) => void;
  onRequestDeleteVault: (vault: VaultRegistryEntry) => void;
}

export function VaultSwitcher({ onSwitchVault, onRequestDeleteVault }: VaultSwitcherProps) {
  const activeVault = useActiveVault();
  const registeredVaults = useRegisteredVaults();
  const [dialogState, setDialogState] = useState<VaultDialogState>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => menuRef.current?.hidePopover();
  const closeDialog = () => setDialogState(null);

  const selectVault = (vaultId: string) => {
    closeMenu();
    onSwitchVault(vaultId);
  };

  const requestDelete = (vault: VaultRegistryEntry) => {
    closeMenu();
    onRequestDeleteVault(vault);
  };

  const openDialog = (nextDialogState: VaultDialogState) => {
    closeMenu();
    setDialogState(nextDialogState);
  };

  return (
    <>
      <button
        type="button"
        className="vault-switcher"
        popoverTarget={VAULT_MENU_ID}
        onClick={() => void refreshVaultList()}
      >
        <span className="vault-switcher__name">{activeVault?.name ?? 'No vault'}</span>
        <ChevronDownIcon className="vault-switcher__chevron" />
      </button>

      <div ref={menuRef} id={VAULT_MENU_ID} popover="auto" className="vault-menu">
        <ul className="vault-menu__list" aria-label="Vaults">
          {registeredVaults.map((vault) => {
            const isActive = vault.id === activeVault?.id;
            return (
              <li key={vault.id} className="vault-menu__row">
                <button
                  type="button"
                  className="vault-menu__item"
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => selectVault(vault.id)}
                >
                  <span className="vault-menu__check">{isActive && <CheckIcon />}</span>
                  <span className="vault-menu__label">{vault.name}</span>
                </button>
                <IconButton label={`Rename ${vault.name}`} onClick={() => openDialog({ kind: 'rename', vault })}>
                  <PencilIcon />
                </IconButton>
                <IconButton label={`Delete ${vault.name}`} onClick={() => requestDelete(vault)}>
                  <TrashIcon />
                </IconButton>
              </li>
            );
          })}
        </ul>
        <button type="button" className="vault-menu__item vault-menu__add" onClick={() => openDialog({ kind: 'add' })}>
          <span className="vault-menu__check"><PlusIcon /></span>
          <span className="vault-menu__label">Add vault</span>
        </button>
      </div>

      <Dialog isOpen={dialogState?.kind === 'add'} title="Add a vault" onClose={closeDialog}>
        <AddVaultForm onDone={closeDialog} onCancel={closeDialog} />
      </Dialog>
      <Dialog isOpen={dialogState?.kind === 'rename'} title="Rename vault" onClose={closeDialog}>
        {dialogState?.kind === 'rename' && (
          <RenameVaultForm
            vaultId={dialogState.vault.id}
            currentName={dialogState.vault.name}
            onDone={closeDialog}
            onCancel={closeDialog}
          />
        )}
      </Dialog>
    </>
  );
}
