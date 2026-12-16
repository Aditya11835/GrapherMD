// State of the find bar: whether it is open and showing the replace row, the find and replace
// text, and the match options. Text and options are kept between openings, as in code editors.

import { useSyncExternalStore } from 'react';
import { createStore } from '../../core/createStore';
import type { TextSearchOptions } from '../../core/textSearch';
import type { FindRow } from './types';

interface FindBarState {
  isOpen: boolean;
  isReplaceVisible: boolean;
  query: string;
  replacement: string;
  options: TextSearchOptions;
  // Changes with each request to focus a row, so opening an already open bar refocuses it.
  focusRequest: { row: FindRow; requestId: number };
}

const findBarStore = createStore<FindBarState>({
  isOpen: false,
  isReplaceVisible: false,
  query: '',
  replacement: '',
  options: { isCaseSensitive: false, isWholeWord: false, isRegex: false },
  focusRequest: { row: 'find', requestId: 0 },
});

// The replace shortcut focuses the replace field, unless there is nothing to find yet.
export function openFindBar(row: FindRow, prefilledQuery: string | null): void {
  findBarStore.setState((state) => {
    const query = prefilledQuery ?? state.query;
    const focusRow: FindRow = row === 'replace' && query !== '' ? 'replace' : 'find';
    return {
      isOpen: true,
      isReplaceVisible: row === 'replace' || (state.isOpen && state.isReplaceVisible),
      query,
      focusRequest: { row: focusRow, requestId: state.focusRequest.requestId + 1 },
    };
  });
}

export function closeFindBar(): void {
  findBarStore.setState({ isOpen: false });
}

export function isFindBarOpen(): boolean {
  return findBarStore.getState().isOpen;
}

export function setFindQueryText(query: string): void {
  findBarStore.setState({ query });
}

export function setReplacementText(replacement: string): void {
  findBarStore.setState({ replacement });
}

export function toggleReplaceRow(): void {
  findBarStore.setState((state) => ({ isReplaceVisible: !state.isReplaceVisible }));
}

export function toggleFindOption(option: keyof TextSearchOptions): void {
  findBarStore.setState((state) => ({ options: { ...state.options, [option]: !state.options[option] } }));
}

export function useFindBarState(): FindBarState {
  return useSyncExternalStore(findBarStore.subscribe, findBarStore.getState);
}
