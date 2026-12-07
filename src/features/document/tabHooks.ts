// React hooks that subscribe to the open tabs, the active tab, or one tab.

import { useSyncExternalStore } from 'react';
import { type DocumentTab, tabsStore } from './tabsStore';

const selectTabs = () => tabsStore.getState().tabs;
const selectActiveTabId = () => tabsStore.getState().activeTabId;
const selectActiveFilePath = () => {
  const { tabs, activeTabId } = tabsStore.getState();
  return tabs.find((tab) => tab.id === activeTabId)?.filePath ?? null;
};

export function useTabs(): DocumentTab[] {
  return useSyncExternalStore(tabsStore.subscribe, selectTabs);
}

export function useActiveTabId(): string | null {
  return useSyncExternalStore(tabsStore.subscribe, selectActiveTabId);
}

export function useActiveFilePath(): string | null {
  return useSyncExternalStore(tabsStore.subscribe, selectActiveFilePath);
}

export function useTab(tabId: string): DocumentTab | undefined {
  return useSyncExternalStore(tabsStore.subscribe, () => tabsStore.getState().tabs.find((tab) => tab.id === tabId));
}
