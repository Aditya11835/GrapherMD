// Top-level app shell: title bar with tabs, sidebar, workspace header, and one editor per open tab.
// Also mounts the find bar and the app-wide overlays (slash menu, right-click menu, link picker,
// math editor, color menu, unsaved prompt, sync setup prompt, notifications) and the hooks for
// shortcuts, tab persistence, close guarding, link maintenance, page edit times, Google Drive sync,
// and vault moves asked for in the settings window.

import { Button, PlusIcon } from './components';
import { useActiveTabId, useTabs } from './features/document';
import { ContextMenu } from './features/context-menu';
import { PageEditor, useActiveEditor } from './features/editor';
import { FindBar } from './features/find-replace';
import { LinkPicker } from './features/link-picker';
import { MathEditor } from './features/math';
import { NotificationRegion } from './features/notifications';
import { useLinkMaintenance } from './features/page-links';
import { LocationSetupScreen, useVaultRelocationRequests } from './features/settings';
import { Sidebar, useIsSidebarCollapsed, useSidebarShortcut } from './features/sidebar';
import { SlashMenu } from './features/slash-menu';
import { SyncSetupPrompt, useSyncScheduler } from './features/sync';
import { ColorMenu } from './features/text-color';
import { TitleBar } from './features/title-bar';
import { WorkspaceHeader } from './features/toolbar';
import { UnsavedChangesDialog, useWindowCloseGuard } from './features/unsaved-guard';
import { useActiveVault, useVaultListRefreshOnFocus, useVaultStatus, WelcomeScreen, type VaultPage } from './features/vault';
import {
  createAndOpenPage,
  editorHost,
  openVaultPage,
  requestVaultSwitch,
  usePageEditTimes,
  useTabSession,
  useWorkspaceShortcuts,
} from './features/workspace';

const openPageFromSidebar = (page: VaultPage) => openVaultPage(page);
const switchVaultFromSidebar = (vaultId: string) => void requestVaultSwitch(vaultId);

// Every open tab keeps its editor mounted (hidden when inactive), so undo history and scroll survive tab switches.
function TabEditors() {
  const tabs = useTabs();
  const activeTabId = useActiveTabId();
  return tabs.map((tab) => (
    <PageEditor key={`${tab.id}:${tab.sessionId}`} tabId={tab.id} filePath={tab.filePath} isActive={tab.id === activeTabId} host={editorHost} />
  ));
}

function ActiveFindBar() {
  return <FindBar editor={useActiveEditor()} />;
}

function EmptyWorkspace() {
  const activeVault = useActiveVault();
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

function WorkspaceContent() {
  const vaultStatus = useVaultStatus();
  const activeTabId = useActiveTabId();
  if (vaultStatus === 'loading') return null;
  if (vaultStatus === 'needs-location') return <LocationSetupScreen />;
  return (
    <>
      <TabEditors />
      {!activeTabId && <EmptyWorkspace />}
    </>
  );
}

export function App() {
  const isSidebarCollapsed = useIsSidebarCollapsed();
  useSidebarShortcut();
  useVaultListRefreshOnFocus();
  useWorkspaceShortcuts();
  useWindowCloseGuard();
  useTabSession();
  usePageEditTimes();
  useLinkMaintenance();
  useVaultRelocationRequests();
  useSyncScheduler();

  return (
    <div className="app-frame" data-sidebar={isSidebarCollapsed ? 'collapsed' : 'expanded'}>
      <TitleBar />
      <div className="app-shell">
        <Sidebar onOpenPage={openPageFromSidebar} onCreatePage={createAndOpenPage} onSwitchVault={switchVaultFromSidebar} />
        <main className="workspace">
          <WorkspaceHeader />
          <div className="workspace__body">
            <WorkspaceContent />
            <ActiveFindBar />
          </div>
        </main>
      </div>
      <SlashMenu />
      <ContextMenu />
      <LinkPicker />
      <MathEditor />
      <ColorMenu />
      <UnsavedChangesDialog />
      <SyncSetupPrompt />
      <NotificationRegion />
    </div>
  );
}
