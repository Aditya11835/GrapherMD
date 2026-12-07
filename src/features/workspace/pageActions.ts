// Page commands that span features: open pages and files in tabs, create pages and sub-pages,
// switch vaults, and keep the sidebar on the active tab's vault.

import { getDirName, pageTitleFromPath, stripMarkdownExtension } from '../../core/paths';
import { activeTab, openTab, showNoTab, tabsStore } from '../document';
import { notifyError } from '../notifications';
import { revealPageInTree } from '../sidebar';
import { createPage, findVaultOfPath, locatePage, switchVault, vaultStore, type VaultPage } from '../vault';

export function openVaultPage(page: VaultPage): void {
  openTab(page.path, page.title);
}

// A file in one of the vaults opens as that vault's page; anything else opens with its file name as title.
export function openFileInTab(filePath: string): void {
  const located = locatePage(filePath);
  if (located) openTab(located.page.path, located.page.title);
  else openTab(filePath, pageTitleFromPath(filePath));
}

export async function createAndOpenPage(parentFolderRelativePath = ''): Promise<VaultPage | null> {
  try {
    const createdPage = await createPage(parentFolderRelativePath);
    openVaultPage(createdPage);
    return createdPage;
  } catch (error) {
    notifyError(error, 'Could not create a page.');
    return null;
  }
}

function isInVault(filePath: string, vaultId: string): boolean {
  return findVaultOfPath(filePath)?.id === vaultId;
}

// Tabs stay open across vaults. Switching shows the vault's own tab when one is open, else its start screen.
export async function requestVaultSwitch(vaultId: string): Promise<void> {
  if (vaultStore.getState().activeVault?.id === vaultId) return;
  await switchVault(vaultId);
  if (vaultStore.getState().activeVault?.id !== vaultId) return;
  const currentTab = activeTab();
  if (currentTab && isInVault(currentTab.filePath, vaultId)) return;
  const vaultTab = tabsStore.getState().tabs.find((tab) => isInVault(tab.filePath, vaultId));
  if (vaultTab) openTab(vaultTab.filePath, vaultTab.title);
  else showNoTab();
}

// The sidebar follows the active tab, so a tab from another vault brings its vault along.
export async function followActiveTabVault(): Promise<void> {
  const currentTab = activeTab();
  const tabVault = currentTab ? findVaultOfPath(currentTab.filePath) : null;
  if (tabVault && tabVault.id !== vaultStore.getState().activeVault?.id) await switchVault(tabVault.id);
}

// Sub-pages live in a folder named after the parent page, in the parent's own vault.
export async function createSubPage(parentFilePath: string): Promise<{ filePath: string; title: string } | null> {
  const parent = locatePage(parentFilePath);
  if (!parent) return null;
  try {
    const subPage = await createPage(stripMarkdownExtension(parent.page.relativePath), undefined, parent.vault);
    if (vaultStore.getState().activeVault?.id === parent.vault.id) revealPageInTree(subPage.relativePath);
    return { filePath: subPage.path, title: subPage.title };
  } catch (error) {
    notifyError(error, 'Could not create a sub-page.');
    return null;
  }
}

export function isSubPageOf(childRelativePath: string, parentRelativePath: string): boolean {
  return getDirName(childRelativePath) === stripMarkdownExtension(parentRelativePath);
}
