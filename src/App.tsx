import { Button, PlusIcon } from './components';
import { useActiveFilePath, useDocumentSessionId } from './features/document';
import { PageEditor, type EditorHost } from './features/editor';
import { NotificationRegion } from './features/notifications';
import { LocationSetupScreen } from './features/settings';
import { Sidebar, useIsSidebarCollapsed, useSidebarShortcut } from './features/sidebar';
import { SlashMenu } from './features/slash-menu';
import { WorkspaceHeader } from './features/toolbar';
import { UnsavedChangesDialog, useWindowCloseGuard } from './features/unsaved-guard';
import { useActiveVault, useVaultListRefreshOnFocus, useVaultStatus, WelcomeScreen, type VaultPage } from './features/vault';
import {
  canCreateSubPage,
  createAndOpenPage,
  createSubPageLink,
  openPageLink,
  openVaultPage,
  requestVaultSwitch,
  useActiveDocumentInfo,
  useWorkspaceShortcuts,
} from './features/workspace';

const editorHost: EditorHost = { openPageLink, canCreateSubPage, createSubPage: createSubPageLink };

const openPageFromSidebar = (page: VaultPage) => void openVaultPage(page);
const switchVaultFromSidebar = (vaultId: string) => void requestVaultSwitch(vaultId);

function WorkspaceContent() {
  const vaultStatus = useVaultStatus();
  const activeVault = useActiveVault();
  const activeFilePath = useActiveFilePath();
  const documentSessionId = useDocumentSessionId();

  if (vaultStatus === 'loading') return null;
  if (vaultStatus === 'needs-location') return <LocationSetupScreen />;
  if (activeFilePath) return <PageEditor key={documentSessionId} filePath={activeFilePath} host={editorHost} />;
  if (!activeVault) return <WelcomeScreen />;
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

// Kept separate so document changes re-render only this prompt, not the whole shell.
function UnsavedChangesPrompt() {
  const documentInfo = useActiveDocumentInfo();
  return <UnsavedChangesDialog documentTitle={documentInfo?.title ?? 'this page'} />;
}

export function App() {
  const isSidebarCollapsed = useIsSidebarCollapsed();
  useSidebarShortcut();
  useVaultListRefreshOnFocus();
  useWorkspaceShortcuts();
  useWindowCloseGuard();

  return (
    <div className="app-shell" data-sidebar={isSidebarCollapsed ? 'collapsed' : 'expanded'}>
      <Sidebar onOpenPage={openPageFromSidebar} onCreatePage={createAndOpenPage} onSwitchVault={switchVaultFromSidebar} />
      <main className="workspace">
        <WorkspaceHeader />
        <div className="workspace__body">
          <WorkspaceContent />
        </div>
      </main>
      <SlashMenu />
      <UnsavedChangesPrompt />
      <NotificationRegion />
    </div>
  );
}
