import { useState } from 'react';
import { Button, PlusIcon } from '../../components';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { pageNodeId } from '../../core/pageTree';
import { stripMarkdownExtension } from '../../core/paths';
import { BinButton, DeleteVaultDialog } from '../bin';
import { SettingsButton } from '../settings';
import { useActiveVault, useVaultPages, VaultSwitcher } from '../vault';
import { PageTree } from './PageTree';
import { setRenamingNode } from './pageTreeStore';
import { useIsSidebarCollapsed } from './sidebarStore';
import type { SidebarProps } from './types';
import './sidebar.css';

export function Sidebar({ onOpenPage, onCreatePage, onSwitchVault }: SidebarProps) {
  const isCollapsed = useIsSidebarCollapsed();
  const activeVault = useActiveVault();
  const hasPages = useVaultPages().length > 0;
  const [vaultAwaitingDelete, setVaultAwaitingDelete] = useState<VaultRegistryEntry | null>(null);

  const createTopLevelPage = async () => {
    const createdPage = await onCreatePage();
    if (createdPage) setRenamingNode(pageNodeId(stripMarkdownExtension(createdPage.relativePath)));
  };

  return (
    <aside className="sidebar" aria-label="Pages" inert={isCollapsed}>
      <div className="sidebar__header">
        <VaultSwitcher onSwitchVault={onSwitchVault} onRequestDeleteVault={setVaultAwaitingDelete} />
        <Button variant="secondary" className="sidebar__new-page" onClick={createTopLevelPage} disabled={!activeVault}>
          <PlusIcon />
          New page
        </Button>
      </div>

      <nav className="sidebar__pages" aria-label="Vault pages">
        {activeVault && !hasPages && (
          <p className="sidebar__empty">No pages yet. Create your first page to start writing.</p>
        )}
        <PageTree onOpenPage={onOpenPage} onCreatePage={onCreatePage} />
      </nav>

      <div className="sidebar__footer">
        <BinButton />
        <SettingsButton />
      </div>

      <DeleteVaultDialog vault={vaultAwaitingDelete} onClose={() => setVaultAwaitingDelete(null)} />
    </aside>
  );
}
