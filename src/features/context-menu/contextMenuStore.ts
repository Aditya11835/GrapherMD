// State of the right-click menu: the open request (target and pointer position) and a counter that
// gives each opening a fresh menu.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import type { Editor } from '@tiptap/core';
import type { TableAxis } from '../tables';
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

// Opened by a row or column handle, after it has selected that row or column.
export function openTableLineMenu(editor: Editor, axis: TableAxis, pointerX: number, pointerY: number): void {
  openContextMenu({ target: { kind: 'table-line', editor, axis }, pointerX, pointerY });
}

const selectState = () => contextMenuStore.getState();

export function useContextMenuState(): ContextMenuState {
  return useSyncExternalStore(contextMenuStore.subscribe, selectState);
}
