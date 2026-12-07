import { useMemo } from 'react';
import { getDirName, pageTitleFromPath } from '../../core/paths';
import { useActiveFilePath } from '../document';
import { useVaultPages, type VaultPage } from '../vault';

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
  const pages = useVaultPages();

  return useMemo(() => {
    if (!activeFilePath) return null;
    const page = pages.find((candidate) => candidate.path === activeFilePath);
    if (!page) {
      return { title: pageTitleFromPath(activeFilePath), parentTitles: [], location: activeFilePath, isOutsideVault: true };
    }
    return { title: page.title, parentTitles: parentTitlesOf(page, pages), location: page.relativePath, isOutsideVault: false };
  }, [activeFilePath, pages]);
}
