// App keyboard shortcuts handled in the renderer: save, Save As, new page, open, refresh, close
// tab, and moving between tabs.

import { useEffect } from 'react';
import { platformShell } from '../../adapters';
import { createAndOpenPage } from './pageActions';
import { openExternalFile, refreshWorkspace, saveDocument, saveDocumentAs } from './fileActions';
import { activateTab, tabsStore } from '../document';
import { isSidebarCollapsed, startRenamingPage } from '../sidebar';
import { requestCloseTab } from '../unsaved-guard';
import { vaultStore } from '../vault';

type ShortcutAction = () => void | Promise<void>;

const isMac = platformShell.platform === 'darwin';

async function createPageFromShortcut(): Promise<void> {
  if (!vaultStore.getState().activeVault) return;
  const createdPage = await createAndOpenPage();
  // A collapsed sidebar is inert, so the rename field could not take focus there.
  if (createdPage && !isSidebarCollapsed()) startRenamingPage(createdPage.relativePath);
}

async function closeActiveTab(): Promise<void> {
  const { activeTabId } = tabsStore.getState();
  if (activeTabId) await requestCloseTab(activeTabId);
}

function cycleTabs(step: 1 | -1): void {
  const { tabs, activeTabId } = tabsStore.getState();
  if (tabs.length < 2) return;
  const activeIndex = tabs.findIndex((tab) => tab.id === activeTabId);
  const nextTab = tabs[(activeIndex + step + tabs.length) % tabs.length];
  if (nextTab) activateTab(nextTab.id);
}

// Ctrl+Tab and Ctrl+PageDown move between tabs on every platform, as in browsers and VS Code.
function tabShortcutFor(event: KeyboardEvent): ShortcutAction | null {
  if (!event.ctrlKey || event.altKey) return null;
  if (event.key === 'Tab') return () => cycleTabs(event.shiftKey ? -1 : 1);
  if (event.key === 'PageDown' && !event.shiftKey) return () => cycleTabs(1);
  if (event.key === 'PageUp' && !event.shiftKey) return () => cycleTabs(-1);
  return null;
}

function shortcutFor(event: KeyboardEvent): ShortcutAction | null {
  if (event.key === 'F5') return refreshWorkspace;
  const tabShortcut = tabShortcutFor(event);
  if (tabShortcut) return tabShortcut;
  const isPrimaryModifierPressed = isMac ? event.metaKey : event.ctrlKey;
  if (!isPrimaryModifierPressed || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === 's') return event.shiftKey ? saveDocumentAs : saveDocument;
  if (event.shiftKey) return null;
  if (key === 'n') return createPageFromShortcut;
  if (key === 'o') return openExternalFile;
  if (key === 'r') return refreshWorkspace;
  if (key === 'w') return closeActiveTab;
  return null;
}

// There is no application menu on Windows and Linux, so file shortcuts are handled here.
export function useWorkspaceShortcuts(): void {
  useEffect(() => {
    const runShortcut = (event: KeyboardEvent) => {
      const action = shortcutFor(event);
      if (!action) return;
      event.preventDefault();
      // Holding Ctrl+Tab may cycle through tabs; other shortcuts run once per press.
      if (event.repeat && event.key !== 'Tab') return;
      void action();
    };
    window.addEventListener('keydown', runShortcut);
    return () => window.removeEventListener('keydown', runShortcut);
  }, []);
}
