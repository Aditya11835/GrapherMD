import { stripMarkdownExtension } from '../../core/paths';
import type { WikiLink } from '../../core/wikiLinks';
import { documentStore, setActiveFilePath } from '../document';
import { notify, notifyError } from '../notifications';
import { revealPageInTree } from '../sidebar';
import { runGuarded } from '../unsaved-guard';
import { activePageRelativePath, createPage, switchVault, vaultStore, type VaultPage } from '../vault';

export async function openVaultPage(page: VaultPage): Promise<void> {
  if (documentStore.getState().activeFilePath === page.path) return;
  await runGuarded(() => setActiveFilePath(page.path));
}

export async function createAndOpenPage(parentFolderRelativePath = ''): Promise<VaultPage | null> {
  let createdPage: VaultPage | null = null;
  try {
    await runGuarded(async () => {
      createdPage = await createPage(parentFolderRelativePath);
      setActiveFilePath(createdPage.path);
    });
  } catch (error) {
    notifyError(error, 'Could not create a page.');
  }
  return createdPage;
}

export async function requestVaultSwitch(vaultId: string): Promise<void> {
  if (vaultStore.getState().activeVault?.id === vaultId) return;
  await runGuarded(() => switchVault(vaultId));
}

// Targets are vault-relative paths, so a link always reaches the same page even when titles repeat.
export function openPageLink(target: string): void {
  const linkedPage = vaultStore.getState().pages.find((page) => page.relativePath === `${target}.md`);
  if (!linkedPage) {
    notify(`The linked page "${target}" is not in this vault.`, 'error');
    return;
  }
  void openVaultPage(linkedPage);
}

export function canCreateSubPage(): boolean {
  return activePageRelativePath() !== null;
}

// Creates a sub-page of the open page and returns a link to it; the open page stays open.
export async function createSubPageLink(): Promise<WikiLink | null> {
  const parentRelativePath = activePageRelativePath();
  if (!parentRelativePath) return null;
  try {
    const subPage = await createPage(stripMarkdownExtension(parentRelativePath));
    revealPageInTree(subPage.relativePath);
    return { target: stripMarkdownExtension(subPage.relativePath), label: subPage.title };
  } catch (error) {
    notifyError(error, 'Could not create a sub-page.');
    return null;
  }
}
