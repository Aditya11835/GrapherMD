// State of the right-click menu: the open request (target and pointer position) and a counter that
// gives each opening a fresh menu.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import type { ContextMenuRequest } from './types';

interface ContextMenuState {
  request: ContextMenuRequest | null;
  requestId: number;
}

const contextMenuStore = createStore<ContextMenuState>({ request: null, requestId: 0 });

export function openContextMenu(request: ContextMenuRequest): void {
  contextMenuStore.setState((state) => ({ request, requestId: state.requestId + 1 }));
}

export function closeContextMenu(): void {
  if (contextMenuStore.getState().request) contextMenuStore.setState({ request: null });
}

const selectState = () => contextMenuStore.getState();

export function useContextMenuState(): ContextMenuState {
  return useSyncExternalStore(contextMenuStore.subscribe, selectState);
}
