// Keeps links correct in the background: rebuilds the index when pages change, reindexes saved
// pages, and rewrites links when pages move. All index work runs through one queue.

import { useEffect } from 'react';
import { tabsStore, type DocumentTab } from '../document';
import { onPathsMoved, onVaultContentChanged, vaultStore } from '../vault';
import { rebuildLinksIndex, reindexFile } from './linkIndexer';
import { rewriteLinksAfterMove } from './linkRewriter';

const REBUILD_DELAY_MS = 300;

// Index work runs one task at a time, so a rebuild never interleaves with a link rewrite.
let pendingWork: Promise<void> = Promise.resolve();

function enqueue(task: () => Promise<void>): Promise<void> {
  pendingWork = pendingWork.then(task, task);
  return pendingWork;
}

let rebuildTimer: number | undefined;

function scheduleRebuild(): void {
  window.clearTimeout(rebuildTimer);
  rebuildTimer = window.setTimeout(() => void enqueue(rebuildLinksIndex), REBUILD_DELAY_MS);
}

function savedTabPaths(previousTabs: DocumentTab[], nextTabs: DocumentTab[]): string[] {
  return nextTabs
    .filter((tab) => !tab.hasUnsavedChanges && previousTabs.find((previousTab) => previousTab.id === tab.id)?.hasUnsavedChanges)
    .map((tab) => tab.filePath);
}

function watchSavedTabs(): () => void {
  let previousTabs = tabsStore.getState().tabs;
  return tabsStore.subscribe(() => {
    const nextTabs = tabsStore.getState().tabs;
    for (const filePath of savedTabPaths(previousTabs, nextTabs)) void enqueue(() => reindexFile(filePath));
    previousTabs = nextTabs;
  });
}

function watchPageListings(): () => void {
  let previousPages = vaultStore.getState().pagesByVaultId;
  return vaultStore.subscribe(() => {
    const nextPages = vaultStore.getState().pagesByVaultId;
    if (nextPages !== previousPages) scheduleRebuild();
    previousPages = nextPages;
  });
}

// Builds the links index, keeps it current as pages are saved, moved, or removed, and rewrites
// links when their targets move. Mounted once by the app shell.
export function useLinkMaintenance(): void {
  useEffect(() => {
    scheduleRebuild();
    const unsubscribers = [
      watchSavedTabs(),
      watchPageListings(),
      onPathsMoved((event) => enqueue(() => rewriteLinksAfterMove(event))),
      onVaultContentChanged(async () => scheduleRebuild()),
    ];
    return () => {
      window.clearTimeout(rebuildTimer);
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  }, []);
}
