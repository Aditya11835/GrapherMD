// The sidebar: vault switcher, page actions (new, sort, expand, collapse), page tree, the Bin and
// Settings buttons, and the handle that resizes it.

import { useState } from 'react';
import type { VaultRegistryEntry } from '../../core/appConfig';
import { BinButton, DeleteVaultDialog } from '../bin';
import { SettingsButton } from '../settings';
import { useActiveVault, useVaultPages, VaultSwitcher } from '../vault';
import { PageTree } from './PageTree';
import { SidebarActions } from './SidebarActions';
import { SidebarResizer } from './SidebarResizer';
import { useSidebarWidth } from './sidebarWidth';
import { useIsSidebarCollapsed } from './sidebarStore';
import type { SidebarProps } from './types';
import './sidebar.css';

export function Sidebar({ onOpenPage, onCreatePage, onSwitchVault }: SidebarProps) {
  const isCollapsed = useIsSidebarCollapsed();
  const activeVault = useActiveVault();
  const hasPages = useVaultPages().length > 0;
  const [vaultAwaitingDelete, setVaultAwaitingDelete] = useState<VaultRegistryEntry | null>(null);
  useSidebarWidth();

  return (
    <aside className="sidebar" aria-label="Pages" inert={isCollapsed}>
      <div className="sidebar__header">
        <VaultSwitcher onSwitchVault={onSwitchVault} onRequestDeleteVault={setVaultAwaitingDelete} />
        <SidebarActions onCreatePage={onCreatePage} />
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

      <SidebarResizer />
      <DeleteVaultDialog vault={vaultAwaitingDelete} onClose={() => setVaultAwaitingDelete(null)} />
    </aside>
  );
}
