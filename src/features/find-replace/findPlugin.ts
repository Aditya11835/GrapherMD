// Editor extension that keeps each page's find state (search, matches, active match) and
// highlights the matches with decorations, which never change the saved document. Matches are
// found again after every edit so they stay correct while the page changes.

import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { buildSearchPattern } from '../../core/textSearch';
import { findMatchesInDoc, matchIndexFrom } from './findMatches';
import type { FindQuery, FindState } from './types';

export type FindAction =
  | { type: 'search'; search: FindQuery; anchorPosition: number }
  | { type: 'activate'; index: number }
  | { type: 'close' };

export const findPluginKey = new PluginKey<FindState>('findInPage');

export const CLOSED_FIND_STATE: FindState = { search: null, pattern: { kind: 'empty' }, matches: [], activeIndex: 0 };

function searchDoc(doc: ProseMirrorNode, search: FindQuery, anchorPosition: number): FindState {
  const pattern = buildSearchPattern(search.query, search.options);
  const matches = pattern.kind === 'valid' ? findMatchesInDoc(doc, pattern.pattern) : [];
  return { search, pattern, matches, activeIndex: matchIndexFrom(matches, anchorPosition) };
}

// After an edit, the active match stays the one at (or next after) where it was.
function applyFindAction(state: FindState, action: FindAction | undefined, doc: ProseMirrorNode, mapPosition: (position: number) => number): FindState {
  if (action?.type === 'close') return CLOSED_FIND_STATE;
  if (action?.type === 'search') return searchDoc(doc, action.search, action.anchorPosition);
  if (action?.type === 'activate') return { ...state, activeIndex: action.index };
  if (!state.search) return state;
  const activeMatch = state.matches[state.activeIndex];
  return searchDoc(doc, state.search, activeMatch ? mapPosition(activeMatch.from) : 0);
}

// Decorations are rebuilt only when the find state changes, not on every view update.
const decorationsByState = new WeakMap<FindState, DecorationSet>();

function matchDecorations(editorState: EditorState): DecorationSet | null {
  const findState = findPluginKey.getState(editorState);
  if (!findState || findState.matches.length === 0) return null;
  const cached = decorationsByState.get(findState);
  if (cached) return cached;
  const decorations = findState.matches.map((match, index) =>
    Decoration.inline(match.from, match.to, { class: index === findState.activeIndex ? 'find-match find-match--active' : 'find-match' }),
  );
  const decorationSet = DecorationSet.create(editorState.doc, decorations);
  decorationsByState.set(findState, decorationSet);
  return decorationSet;
}

export const FindInPage = Extension.create({
  name: 'findInPage',

  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: findPluginKey,
        state: {
          init: () => CLOSED_FIND_STATE,
          apply: (transaction, findState) => {
            const action = transaction.getMeta(findPluginKey) as FindAction | undefined;
            if (!action && !transaction.docChanged) return findState;
            return applyFindAction(findState, action, transaction.doc, (position) => transaction.mapping.map(position));
          },
        },
        props: { decorations: matchDecorations },
      }),
    ];
  },
});
