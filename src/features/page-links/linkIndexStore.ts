// In-memory links index (each page's link targets) as an immutable snapshot store, plus the
// backlink lookup used by the backlinks panel.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import { isSamePath, toPosixPath } from '../../core/paths';

export interface IndexedPage {
  vaultId: string;
  // Absolute paths of the pages and files this page links to.
  targets: string[];
}

export type LinkIndex = ReadonlyMap<string, IndexedPage>;

// Replaced on every change, so React can compare snapshots by identity.
const linkIndexStore = createStore<{ index: LinkIndex }>({ index: new Map() });

function updateIndex(applyUpdate: (draft: Map<string, IndexedPage>) => void): void {
  const draft = new Map(linkIndexStore.getState().index);
  applyUpdate(draft);
  linkIndexStore.setState({ index: draft });
}

export function replaceVaultEntries(vaultId: string, entries: Map<string, IndexedPage>): void {
  updateIndex((draft) => {
    for (const [sourcePath, entry] of draft) {
      if (entry.vaultId === vaultId) draft.delete(sourcePath);
    }
    for (const [sourcePath, entry] of entries) draft.set(toPosixPath(sourcePath), entry);
  });
}

export function dropVaultsExcept(vaultIds: ReadonlySet<string>): void {
  updateIndex((draft) => {
    for (const [sourcePath, entry] of draft) {
      if (!vaultIds.has(entry.vaultId)) draft.delete(sourcePath);
    }
  });
}

export function setIndexedPage(sourcePath: string, entry: IndexedPage): void {
  updateIndex((draft) => draft.set(toPosixPath(sourcePath), entry));
}

export function currentLinkIndex(): LinkIndex {
  return linkIndexStore.getState().index;
}

export function backlinkSourcesOf(index: LinkIndex, filePath: string): string[] {
  const sources: string[] = [];
  for (const [sourcePath, entry] of index) {
    if (!isSamePath(sourcePath, filePath) && entry.targets.some((target) => isSamePath(target, filePath))) sources.push(sourcePath);
  }
  return sources;
}

const selectIndex = () => linkIndexStore.getState().index;

export function useLinkIndex(): LinkIndex {
  return useSyncExternalStore(linkIndexStore.subscribe, selectIndex);
}
