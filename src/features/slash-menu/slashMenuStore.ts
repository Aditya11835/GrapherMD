// State of the slash menu (open, items, selection, caret position) and its selection actions.
// Keyboard moves reveal the selected item; pointer moves never scroll the list.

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
  // True when the selection moved by keyboard, so the list scrolls to keep it in view.
  shouldRevealSelection: boolean;
  caretRect: CaretRect | null;
  selectItem: ((item: SlashCommandItem) => void) | null;
}

const closedState: SlashMenuState = { isOpen: false, items: [], selectedIndex: 0, shouldRevealSelection: false, caretRect: null, selectItem: null };

export const slashMenuStore = createStore<SlashMenuState>(closedState);

export function showSlashMenu(update: Pick<SlashMenuState, 'items' | 'caretRect' | 'selectItem'>): void {
  const { isOpen, items } = slashMenuStore.getState();
  const isSameList = isOpen && items.length === update.items.length && items.every((item, index) => item === update.items[index]);
  if (isSameList) {
    slashMenuStore.setState({ ...update });
    return;
  }
  slashMenuStore.setState({ ...update, isOpen: true, selectedIndex: 0, shouldRevealSelection: true });
}

export function hideSlashMenu(): void {
  slashMenuStore.setState(closedState);
}

export function isSlashMenuOpen(): boolean {
  return slashMenuStore.getState().isOpen;
}

export function moveSlashSelection(step: 1 | -1): void {
  const { items, selectedIndex } = slashMenuStore.getState();
  if (items.length === 0) return;
  slashMenuStore.setState({ selectedIndex: (selectedIndex + step + items.length) % items.length, shouldRevealSelection: true });
}

export function setSlashSelectionFromPointer(selectedIndex: number): void {
  slashMenuStore.setState({ selectedIndex, shouldRevealSelection: false });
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
