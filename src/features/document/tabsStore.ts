// Store of open document tabs: which files are open, which one is active, their titles, and
// whether they have unsaved changes. Opening, closing, reloading, and following renames happen here;
// the unsaved state is also reported to the main process for the close guard.

import { platformShell } from '../../adapters';
import { createStore } from '../../core/createStore';
import { isSamePath } from '../../core/paths';

export interface DocumentTab {
  id: string;
  filePath: string;
  title: string;
  // Changes when the file is reloaded from disk, so its editor is rebuilt. A rename keeps it.
  sessionId: number;
  hasUnsavedChanges: boolean;
}

interface TabsState {
  tabs: DocumentTab[];
  activeTabId: string | null;
}

export const tabsStore = createStore<TabsState>({ tabs: [], activeTabId: null });

let nextSessionId = 1;

function updateTab(tabId: string, patch: Partial<DocumentTab>): void {
  tabsStore.setState((state) => ({ tabs: state.tabs.map((tab) => (tab.id === tabId ? { ...tab, ...patch } : tab)) }));
}

function reportUnsavedState(): void {
  platformShell.setDirtyState(tabsStore.getState().tabs.some((tab) => tab.hasUnsavedChanges));
}

export function findTab(tabId: string): DocumentTab | undefined {
  return tabsStore.getState().tabs.find((tab) => tab.id === tabId);
}

export function findTabByPath(filePath: string): DocumentTab | undefined {
  return tabsStore.getState().tabs.find((tab) => isSamePath(tab.filePath, filePath));
}

export function activeTab(): DocumentTab | null {
  const { tabs, activeTabId } = tabsStore.getState();
  return tabs.find((tab) => tab.id === activeTabId) ?? null;
}

// Focuses the tab already showing this file, or opens a new tab next to the current one.
export function openTab(filePath: string, title: string): DocumentTab {
  const existingTab = findTabByPath(filePath);
  if (existingTab) {
    tabsStore.setState({ activeTabId: existingTab.id });
    return existingTab;
  }
  const newTab: DocumentTab = { id: crypto.randomUUID(), filePath, title, sessionId: nextSessionId++, hasUnsavedChanges: false };
  tabsStore.setState(({ tabs, activeTabId }) => {
    const activeIndex = tabs.findIndex((tab) => tab.id === activeTabId);
    const insertIndex = activeIndex < 0 ? tabs.length : activeIndex + 1;
    return { tabs: [...tabs.slice(0, insertIndex), newTab, ...tabs.slice(insertIndex)], activeTabId: newTab.id };
  });
  return newTab;
}

export function activateTab(tabId: string): void {
  if (findTab(tabId)) tabsStore.setState({ activeTabId: tabId });
}

// Keeps every tab open but shows none, as when switching to a vault that has no open tab.
export function showNoTab(): void {
  tabsStore.setState({ activeTabId: null });
}

// Closes without asking; callers that may lose edits go through the unsaved-changes guard first.
export function closeTabs(tabIds: ReadonlySet<string>): void {
  tabsStore.setState(({ tabs, activeTabId }) => {
    const remainingTabs = tabs.filter((tab) => !tabIds.has(tab.id));
    if (!activeTabId || !tabIds.has(activeTabId)) return { tabs: remainingTabs, activeTabId };
    const closedIndex = tabs.findIndex((tab) => tab.id === activeTabId);
    const neighbour = remainingTabs[Math.min(closedIndex, remainingTabs.length - 1)] ?? null;
    return { tabs: remainingTabs, activeTabId: neighbour?.id ?? null };
  });
  reportUnsavedState();
}

export function setTabUnsaved(tabId: string, hasUnsavedChanges: boolean): void {
  if (findTab(tabId)?.hasUnsavedChanges === hasUnsavedChanges) return;
  updateTab(tabId, { hasUnsavedChanges });
  reportUnsavedState();
}

export function reloadTab(tabId: string): void {
  updateTab(tabId, { sessionId: nextSessionId++, hasUnsavedChanges: false });
  reportUnsavedState();
}

// Follows renames and moves: mapPath returns the new path for an affected file, or null.
export function remapTabPaths(mapPath: (filePath: string) => string | null): void {
  const { tabs } = tabsStore.getState();
  const nextTabs = tabs.map((tab) => {
    const nextPath = mapPath(tab.filePath);
    return nextPath && nextPath !== tab.filePath ? { ...tab, filePath: nextPath } : tab;
  });
  if (nextTabs.some((tab, index) => tab !== tabs[index])) tabsStore.setState({ tabs: nextTabs });
}

export function setTabTitles(titleFor: (filePath: string) => string | null): void {
  const { tabs } = tabsStore.getState();
  const nextTabs = tabs.map((tab) => {
    const title = titleFor(tab.filePath);
    return title !== null && title !== tab.title ? { ...tab, title } : tab;
  });
  if (nextTabs.some((tab, index) => tab !== tabs[index])) tabsStore.setState({ tabs: nextTabs });
}

export function moveTabToFile(tabId: string, filePath: string, title: string): void {
  updateTab(tabId, { filePath, title });
}
