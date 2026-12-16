// Find and replace commands on one editor: search, move between matches, replace the active match
// or every match (one undo step each), and close, which selects the active match.

import type { Editor } from '@tiptap/core';
import { TextSelection, type Transaction } from '@tiptap/pm/state';
import { expandReplacement } from '../../core/textSearch';
import { CLOSED_FIND_STATE, findPluginKey, type FindAction } from './findPlugin';
import { scrollActiveMatchIntoView } from './scrollToMatch';
import type { FindMatch, FindQuery, FindState } from './types';

export function findStateOf(editor: Editor): FindState {
  return findPluginKey.getState(editor.state) ?? CLOSED_FIND_STATE;
}

function dispatchFindAction(editor: Editor, action: FindAction, transaction: Transaction = editor.state.tr): void {
  editor.view.dispatch(transaction.setMeta(findPluginKey, action));
}

// A changed query keeps its place: matching starts at the active match, or at the caret when the
// bar has just opened.
export function runSearch(editor: Editor, search: FindQuery): void {
  const currentState = findStateOf(editor);
  const activeMatch = currentState.matches[currentState.activeIndex];
  const anchorPosition = currentState.search && activeMatch ? activeMatch.from : editor.state.selection.from;
  dispatchFindAction(editor, { type: 'search', search, anchorPosition });
  scrollActiveMatchIntoView(editor);
}

export function stepToMatch(editor: Editor, step: 1 | -1): void {
  const { matches, activeIndex } = findStateOf(editor);
  if (matches.length === 0) return;
  dispatchFindAction(editor, { type: 'activate', index: (activeIndex + step + matches.length) % matches.length });
  scrollActiveMatchIntoView(editor);
}

// Also called when the bar leaves an editor, which may be one whose tab was just closed.
export function closeSearch(editor: Editor, shouldSelectActiveMatch: boolean): void {
  if (editor.isDestroyed) return;
  const { search, matches, activeIndex } = findStateOf(editor);
  if (!search) return;
  const activeMatch = matches[activeIndex];
  const transaction = editor.state.tr;
  if (shouldSelectActiveMatch && activeMatch) {
    transaction.setSelection(TextSelection.create(editor.state.doc, activeMatch.from, activeMatch.to)).scrollIntoView();
  }
  dispatchFindAction(editor, { type: 'close' }, transaction);
}

function replacementText(findState: FindState, match: FindMatch, replacement: string): string {
  return findState.search?.options.isRegex ? expandReplacement(replacement, match.textMatch) : replacement;
}

// The new text takes the formatting of the first replaced character.
function replaceMatch(transaction: Transaction, match: FindMatch, text: string): void {
  if (text === '') {
    transaction.delete(match.from, match.to);
    return;
  }
  const marks = transaction.doc.nodeAt(match.from)?.marks ?? [];
  transaction.replaceWith(match.from, match.to, transaction.doc.type.schema.text(text, marks));
}

// Moves on to the next match after the replaced text, so a replacement that contains the query is
// not matched again.
export function replaceActiveMatch(editor: Editor, replacement: string): void {
  const findState = findStateOf(editor);
  const activeMatch = findState.matches[findState.activeIndex];
  if (!findState.search || !activeMatch || !editor.isEditable) return;
  const text = replacementText(findState, activeMatch, replacement);
  const transaction = editor.state.tr;
  replaceMatch(transaction, activeMatch, text);
  dispatchFindAction(editor, { type: 'search', search: findState.search, anchorPosition: activeMatch.from + text.length }, transaction);
  scrollActiveMatchIntoView(editor);
}

// Replaced from the end of the page backwards, so earlier match positions stay valid.
export function replaceAllMatches(editor: Editor, replacement: string): number {
  const findState = findStateOf(editor);
  if (!findState.search || findState.matches.length === 0 || !editor.isEditable) return 0;
  const transaction = editor.state.tr;
  for (const match of [...findState.matches].reverse()) replaceMatch(transaction, match, replacementText(findState, match, replacement));
  const anchorPosition = transaction.mapping.map(editor.state.selection.from);
  dispatchFindAction(editor, { type: 'search', search: findState.search, anchorPosition }, transaction);
  return findState.matches.length;
}
