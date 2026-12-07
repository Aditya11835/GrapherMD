// State of the slash menu (open, items, selection, caret position) and its selection actions.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import type { SlashCommandItem } from './types';

export interface CaretRect {
  top: number;
  bottom: number;
  left: number;
}

interface SlashMenuState {
  isOpen: boolean;
  items: SlashCommandItem[];
  selectedIndex: number;
  caretRect: CaretRect | null;
  selectItem: ((item: SlashCommandItem) => void) | null;
}

const closedState: SlashMenuState = { isOpen: false, items: [], selectedIndex: 0, caretRect: null, selectItem: null };

export const slashMenuStore = createStore<SlashMenuState>(closedState);

export function showSlashMenu(update: Pick<SlashMenuState, 'items' | 'caretRect' | 'selectItem'>): void {
  const { isOpen, selectedIndex, items } = slashMenuStore.getState();
  const isSameList = isOpen && items.length === update.items.length && items.every((item, index) => item === update.items[index]);
  slashMenuStore.setState({ ...update, isOpen: true, selectedIndex: isSameList ? selectedIndex : 0 });
}

export function hideSlashMenu(): void {
  slashMenuStore.setState(closedState);
}

export function moveSlashSelection(step: 1 | -1): void {
  const { items, selectedIndex } = slashMenuStore.getState();
  if (items.length === 0) return;
  slashMenuStore.setState({ selectedIndex: (selectedIndex + step + items.length) % items.length });
}

export function setSlashSelection(selectedIndex: number): void {
  slashMenuStore.setState({ selectedIndex });
}

// Returns false when there is nothing to choose, so Enter falls through to the editor.
export function chooseSelectedSlashItem(): boolean {
  const { items, selectedIndex, selectItem } = slashMenuStore.getState();
  const selectedItem = items[selectedIndex];
  if (!selectedItem || !selectItem) return false;
  selectItem(selectedItem);
  return true;
}

const selectState = () => slashMenuStore.getState();

export function useSlashMenuState(): SlashMenuState {
  return useSyncExternalStore(slashMenuStore.subscribe, selectState);
}
