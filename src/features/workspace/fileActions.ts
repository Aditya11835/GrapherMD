// File-level commands: open a Markdown file, Save, Save As, and refresh, which reloads vaults and
// every tab without unsaved changes from disk.

import { fileSystem } from '../../adapters';
import { emitLocalChangeToSync } from '../../core/localChangeEvents';
import { closeTabs, findTab, reloadTab, tabsStore, type DocumentTab } from '../document';
import { saveActiveTab, saveActiveTabAs } from '../editor';
import { notify } from '../notifications';
import { findVaultOfPath, locatePage, refreshAllVaultPages, refreshVaultList } from '../vault';
import { openFileInTab } from './pageActions';

export async function openExternalFile(): Promise<void> {
  const pickedPath = await fileSystem.showOpenMarkdownDialog();
  if (pickedPath) openFileInTab(pickedPath);
}

// A file saved into a vault folder by another name becomes one of its pages, so the listing is refreshed.
export async function saveDocument(): Promise<void> {
  if (!(await saveActiveTab())) return;
  emitLocalChangeToSync();
  const { activeTabId } = tabsStore.getState();
  const savedTab = activeTabId ? findTab(activeTabId) : undefined;
  if (savedTab && findVaultOfPath(savedTab.filePath) && !locatePage(savedTab.filePath)) await refreshAllVaultPages();
}

export async function saveDocumentAs(): Promise<void> {
  const savedPath = await saveActiveTabAs();
  if (!savedPath) return;
  await refreshAllVaultPages();
  emitLocalChangeToSync();
}

async function partitionByExistence(tabs: DocumentTab[]): Promise<{ existing: DocumentTab[]; missing: DocumentTab[] }> {
  const existsFlags = await Promise.all(tabs.map((tab) => fileSystem.pathExists(tab.filePath)));
  return { existing: tabs.filter((_tab, index) => existsFlags[index]), missing: tabs.filter((_tab, index) => !existsFlags[index]) };
}

// Reloads vaults and every tab without unsaved changes from disk. Tabs with unsaved changes keep their
// edits; a clean tab whose file is gone is closed.
export async function refreshWorkspace(): Promise<void> {
  await refreshVaultList();
  const cleanTabs = tabsStore.getState().tabs.filter((tab) => !tab.hasUnsavedChanges);
  const { existing, missing } = await partitionByExistence(cleanTabs);
  for (const tab of existing) reloadTab(tab.id);
  if (missing.length === 0) return;
  closeTabs(new Set(missing.map((tab) => tab.id)));
  const closedNames = missing.map((tab) => `"${tab.title}"`).join(', ');
  notify(`${closedNames} no longer ${missing.length === 1 ? 'exists' : 'exist'} on disk, so ${missing.length === 1 ? 'its tab was' : 'their tabs were'} closed.`);
}
