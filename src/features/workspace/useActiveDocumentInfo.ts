// Describes the active tab for the header: title, parent titles, location, and whether it is
// outside the vaults.

import { useMemo } from 'react';
import { getDirName, pageTitleFromPath } from '../../core/paths';
import { useActiveFilePath } from '../document';
import { locatePage, usePagesByVaultId, type VaultPage } from '../vault';

export interface ActiveDocumentInfo {
  title: string;
  // Titles of the parent pages, so same-titled pages in different places read differently.
  parentTitles: string[];
  // Where the file lives: vault-relative for pages, the full path for files outside any vault.
  location: string;
  isOutsideVault: boolean;
}

function parentTitlesOf(page: VaultPage, pages: VaultPage[]): string[] {
  const parentTitles: string[] = [];
  for (let folder = getDirName(page.relativePath); folder; folder = getDirName(folder)) {
    const parentPage = pages.find((candidate) => candidate.relativePath === `${folder}.md`);
    parentTitles.unshift(parentPage?.title ?? pageTitleFromPath(folder));
  }
  return parentTitles;
}

export function useActiveDocumentInfo(): ActiveDocumentInfo | null {
  const activeFilePath = useActiveFilePath();
  const pagesByVaultId = usePagesByVaultId();

  return useMemo(() => {
    if (!activeFilePath) return null;
    const located = locatePage(activeFilePath);
    if (!located) {
      return { title: pageTitleFromPath(activeFilePath), parentTitles: [], location: activeFilePath, isOutsideVault: true };
    }
    const { vault, page } = located;
    const vaultPages = pagesByVaultId[vault.id] ?? [];
    return { title: page.title, parentTitles: parentTitlesOf(page, vaultPages), location: `${vault.name}/${page.relativePath}`, isOutsideVault: false };
  }, [activeFilePath, pagesByVaultId]);
}
