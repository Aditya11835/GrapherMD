// State of the link picker and its promise-based API: the editor asks for a link target and awaits
// the user's choice (a target, remove, or dismissed).

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import type { LinkPickerRequest, LinkPickerResult } from '../editor';

export interface LinkPickerState {
  request: LinkPickerRequest | null;
  // Changes with every request so the open picker starts fresh even at the same spot.
  requestId: number;
  resolve: ((result: LinkPickerResult) => void) | null;
}

const linkPickerStore = createStore<LinkPickerState>({ request: null, requestId: 0, resolve: null });

// Resolves with the chosen target, 'remove', or null when the picker is dismissed.
export function requestLinkTarget(request: LinkPickerRequest): Promise<LinkPickerResult> {
  finishLinkPicker(null);
  return new Promise((resolve) => linkPickerStore.setState((state) => ({ request, resolve, requestId: state.requestId + 1 })));
}

export function finishLinkPicker(result: LinkPickerResult): void {
  const { resolve } = linkPickerStore.getState();
  if (!resolve) return;
  linkPickerStore.setState({ request: null, resolve: null });
  resolve(result);
}

export function useLinkPickerState(): LinkPickerState {
  return useSyncExternalStore(linkPickerStore.subscribe, linkPickerStore.getState);
}
