// Finds the matches of a pattern in a ProseMirror document. Each run of adjacent text in a text
// block is searched as one string, so a match may cross bold or colored text but not a formula,
// a line break, or a block boundary.

import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { findTextMatches } from '../../core/textSearch';
import type { FindMatch } from './types';

// Keeps highlighting and replace all quick on very large pages.
export const MAX_FIND_MATCHES = 5000;

function collectTextblockMatches(block: ProseMirrorNode, contentStart: number, pattern: RegExp, matches: FindMatch[]): void {
  let runText = '';
  let runStart = contentStart;
  const searchRun = () => {
    for (const textMatch of findTextMatches(runText, pattern, MAX_FIND_MATCHES - matches.length)) {
      matches.push({ from: runStart + textMatch.start, to: runStart + textMatch.end, textMatch });
    }
    runText = '';
  };
  block.forEach((child, offset) => {
    if (!child.isText) {
      searchRun();
      return;
    }
    if (runText === '') runStart = contentStart + offset;
    runText += child.text ?? '';
  });
  searchRun();
}

export function findMatchesInDoc(doc: ProseMirrorNode, pattern: RegExp): FindMatch[] {
  const matches: FindMatch[] = [];
  doc.descendants((node, position) => {
    if (matches.length >= MAX_FIND_MATCHES) return false;
    if (!node.isTextblock) return true;
    collectTextblockMatches(node, position + 1, pattern, matches);
    return false;
  });
  return matches;
}

// The first match at or after the position, wrapping to the first match of the page.
export function matchIndexFrom(matches: readonly FindMatch[], position: number): number {
  const index = matches.findIndex((match) => match.from >= position);
  return index >= 0 ? index : 0;
}
