// Store of the items currently in the Bin, with a React hook for the Bin UI.

import { useSyncExternalStore } from 'react';
import type { BinItem } from '../../core/bin';
import { createStore } from '../../core/createStore';

export const binStore = createStore<{ items: BinItem[] }>({ items: [] });

const selectItems = () => binStore.getState().items;

export function useBinItems(): BinItem[] {
  return useSyncExternalStore(binStore.subscribe, selectItems);
}
