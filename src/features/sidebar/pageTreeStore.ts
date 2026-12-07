// State of the page tree: expanded nodes (remembered per vault) and which row is being renamed.
// Other features use it to reveal a page or start renaming it.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import { readStringArray } from '../../core/guards';
import { ancestorNodeIds, pageNodeIdOf } from '../../core/pageTree';

interface PageTreeState {
  vaultId: string | null;
  expandedIds: ReadonlySet<string>;
  renamingNodeId: string | null;
}

export const pageTreeStore = createStore<PageTreeState>({
  vaultId: null,
  expandedIds: new Set(),
  renamingNodeId: null,
});

const storageKey = (vaultId: string) => `expanded-pages:${vaultId}`;

function readExpandedIds(vaultId: string): Set<string> {
  try {
    return new Set(readStringArray(JSON.parse(localStorage.getItem(storageKey(vaultId)) ?? '[]')));
  } catch {
    return new Set();
  }
}

function saveExpandedIds(expandedIds: ReadonlySet<string>): void {
  const { vaultId } = pageTreeStore.getState();
  pageTreeStore.setState({ expandedIds });
  if (vaultId) localStorage.setItem(storageKey(vaultId), JSON.stringify([...expandedIds]));
}

export function loadPageTreeForVault(vaultId: string | null): void {
  if (pageTreeStore.getState().vaultId === vaultId) return;
  pageTreeStore.setState({ vaultId, expandedIds: vaultId ? readExpandedIds(vaultId) : new Set(), renamingNodeId: null });
}

export function toggleNodeExpanded(nodeId: string): void {
  const expandedIds = new Set(pageTreeStore.getState().expandedIds);
  if (!expandedIds.delete(nodeId)) expandedIds.add(nodeId);
  saveExpandedIds(expandedIds);
}

export function expandNodes(nodeIds: string[]): void {
  const { expandedIds } = pageTreeStore.getState();
  const missingIds = nodeIds.filter((nodeId) => !expandedIds.has(nodeId));
  if (missingIds.length === 0) return;
  saveExpandedIds(new Set([...expandedIds, ...missingIds]));
}

export function setRenamingNode(renamingNodeId: string | null): void {
  pageTreeStore.setState({ renamingNodeId });
}

const selectExpandedIds = () => pageTreeStore.getState().expandedIds;
const selectRenamingNodeId = () => pageTreeStore.getState().renamingNodeId;

export function useExpandedIds(): ReadonlySet<string> {
  return useSyncExternalStore(pageTreeStore.subscribe, selectExpandedIds);
}

export function useRenamingNodeId(): string | null {
  return useSyncExternalStore(pageTreeStore.subscribe, selectRenamingNodeId);
}

// Expands every parent of a page so it is visible in the tree.
export function revealPageInTree(relativePath: string): void {
  expandNodes(ancestorNodeIds(relativePath));
}

export function startRenamingPage(relativePath: string): void {
  revealPageInTree(relativePath);
  setRenamingNode(pageNodeIdOf(relativePath));
}
