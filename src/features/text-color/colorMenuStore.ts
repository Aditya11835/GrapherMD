// State of the color menu: the editor and selection position it was opened for, if any.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import type { ColorMenuRequest } from './types';

interface ColorMenuState {
  request: ColorMenuRequest | null;
  // Changes with every request so a reopened menu starts fresh.
  requestId: number;
}

const colorMenuStore = createStore<ColorMenuState>({ request: null, requestId: 0 });

export function openColorMenuRequest(request: ColorMenuRequest): void {
  colorMenuStore.setState((state) => ({ request, requestId: state.requestId + 1 }));
}

export function closeColorMenu(): void {
  colorMenuStore.setState({ request: null });
}

export function useColorMenuState(): ColorMenuState {
  return useSyncExternalStore(colorMenuStore.subscribe, colorMenuStore.getState);
}
