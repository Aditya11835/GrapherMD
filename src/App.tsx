import { useCallback } from 'react';
import type { VaultFileEntry } from './adapters';
import { Button, PlusIcon } from './components';
import { setActiveFilePath, useActiveFilePath } from './features/document';
import { NotificationRegion, notifyError } from './features/notifications';
import { Sidebar, useIsSidebarCollapsed, useSidebarShortcut } from './features/sidebar';
import { WorkspaceHeader } from './features/toolbar';
import { LocationSetupScreen } from './features/settings';
import {
  createPage,
  switchVault,
  useActiveVault,
  useVaultListRefreshOnFocus,
  useVaultStatus,
  WelcomeScreen,
} from './features/vault';

async function createAndOpenPage(parentFolderRelativePath = ''): Promise<VaultFileEntry | null> {
  try {
    const createdPage = await createPage(parentFolderRelativePath);
    setActiveFilePath(createdPage.path);
    return createdPage;
  } catch (error) {
    notifyError(error, 'Could not create a page.');
    return null;
  }
}

function WorkspaceContent() {
  const vaultStatus = useVaultStatus();
  const activeVault = useActiveVault();
  const activeFilePath = useActiveFilePath();

  if (vaultStatus === 'loading') return null;
  if (vaultStatus === 'needs-location') return <LocationSetupScreen />;
  if (!activeVault) return <WelcomeScreen />;
  if (!activeFilePath) {
    return (
      <section className="workspace__empty">
        <p>Select a page in the sidebar, or start a new one.</p>
        <Button variant="secondary" onClick={() => void createAndOpenPage()}>
          <PlusIcon />
          New page
        </Button>
      </section>
    );
  }
  return (
    <section className="workspace__empty">
      <p>The editor for this page arrives in the next build.</p>
    </section>
  );
}

export function App() {
  const isSidebarCollapsed = useIsSidebarCollapsed();
  useSidebarShortcut();
  useVaultListRefreshOnFocus();

  const openPage = useCallback((page: VaultFileEntry) => setActiveFilePath(page.path), []);
  const requestVaultSwitch = useCallback((vaultId: string) => void switchVault(vaultId), []);

  return (
    <div className="app-shell" data-sidebar={isSidebarCollapsed ? 'collapsed' : 'expanded'}>
      <Sidebar onOpenPage={openPage} onCreatePage={createAndOpenPage} onSwitchVault={requestVaultSwitch} />
      <main className="workspace">
        <WorkspaceHeader />
        <div className="workspace__body">
          <WorkspaceContent />
        </div>
      </main>
      <NotificationRegion />
    </div>
  );
}
