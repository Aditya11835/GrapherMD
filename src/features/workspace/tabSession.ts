// Remembers open tabs between sessions and restores them once vaults load, then keeps the sidebar
// following the active tab's vault.

import { useEffect } from 'react';
import { fileSystem } from '../../adapters';
import { isPathInside } from '../../core/paths';
import { activateTab, findTabByPath, tabsStore } from '../document';
import { useVaultStatus, vaultStore } from '../vault';
import { followActiveTabVault, openFileInTab } from './pageActions';

const OPEN_TABS_STORAGE_KEY = 'open-tabs';

interface StoredTabs {
  filePaths: string[];
  activeFilePath: string | null;
}

function readStoredTabs(): StoredTabs {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(OPEN_TABS_STORAGE_KEY) ?? 'null');
    if (typeof parsed !== 'object' || parsed === null || !('filePaths' in parsed) || !Array.isArray(parsed.filePaths)) {
      return { filePaths: [], activeFilePath: null };
    }
    const filePaths = parsed.filePaths.filter((filePath): filePath is string => typeof filePath === 'string');
    const activeFilePath = 'activeFilePath' in parsed && typeof parsed.activeFilePath === 'string' ? parsed.activeFilePath : null;
    return { filePaths, activeFilePath };
  } catch {
    return { filePaths: [], activeFilePath: null };
  }
}

function storeOpenTabs(): void {
  const { tabs, activeTabId } = tabsStore.getState();
  const storedTabs: StoredTabs = {
    filePaths: tabs.map((tab) => tab.filePath),
    activeFilePath: tabs.find((tab) => tab.id === activeTabId)?.filePath ?? null,
  };
  localStorage.setItem(OPEN_TABS_STORAGE_KEY, JSON.stringify(storedTabs));
}

// Only pages inside the vaults location come back: files elsewhere were opened by hand, and the app
// may no longer be allowed to read them.
async function restoreTabs(): Promise<void> {
  const { vaultsRootPath } = vaultStore.getState().appConfig;
  if (!vaultsRootPath) return;
  const { filePaths, activeFilePath } = readStoredTabs();
  for (const filePath of filePaths) {
    if (isPathInside(vaultsRootPath, filePath) && (await fileSystem.pathExists(filePath))) openFileInTab(filePath);
  }
  const activeTab = activeFilePath ? findTabByPath(activeFilePath) : undefined;
  if (activeTab) activateTab(activeTab.id);
}

// Restores last session's tabs once vaults are loaded, then remembers tabs and keeps the sidebar on the active tab's vault.
export function useTabSession(): void {
  const vaultStatus = useVaultStatus();

  useEffect(() => {
    if (vaultStatus !== 'ready') return;
    let previousActiveTabId = tabsStore.getState().activeTabId;
    let isRestoring = true;
    const unsubscribe = tabsStore.subscribe(() => {
      if (isRestoring) return;
      storeOpenTabs();
      const { activeTabId } = tabsStore.getState();
      if (activeTabId !== previousActiveTabId && activeTabId) void followActiveTabVault();
      previousActiveTabId = activeTabId;
    });
    const restore = async () => {
      await restoreTabs();
      isRestoring = false;
      previousActiveTabId = tabsStore.getState().activeTabId;
      storeOpenTabs();
      await followActiveTabVault();
    };
    void restore();
    return unsubscribe;
  }, [vaultStatus]);
}
