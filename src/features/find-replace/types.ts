// Types for find and replace within a page: one match in the document, the search the find bar
// asks for, and the find state each editor keeps.

import type { SearchPattern, TextMatch, TextSearchOptions } from '../../core/textSearch';

export interface FindMatch {
  from: number;
  to: number;
  textMatch: TextMatch;
}

export interface FindQuery {
  query: string;
  options: TextSearchOptions;
}

export interface FindState {
  // Null while the find bar is closed for this editor.
  search: FindQuery | null;
  pattern: SearchPattern;
  matches: FindMatch[];
  activeIndex: number;
}

export type FindRow = 'find' | 'replace';
