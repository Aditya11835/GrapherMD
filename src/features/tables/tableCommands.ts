// The insertMarkdownTable editor command, used by the slash menu: a table with a header row takes the
// place of the caret's empty line (or goes below its block), with the caret in the first header cell.

import { Extension } from '@tiptap/core';
import { blockInsertRange } from '../../core/blockInsertion';
import { tableContent } from './tableEdits';

const NEW_TABLE_COLUMNS = 3;
const NEW_TABLE_BODY_ROWS = 2;
// From the table's start to inside its first cell's paragraph: table, row, cell, paragraph.
const FIRST_CELL_TEXT_OFFSET = 4;

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    markdownTable: {
      insertMarkdownTable: () => ReturnType;
    };
  }
}

export const MarkdownTableCommands = Extension.create({
  name: 'markdownTableCommands',

  addCommands() {
    return {
      insertMarkdownTable:
        () =>
        ({ state, chain }) => {
          const { from, to, isAtDocumentEnd } = blockInsertRange(state);
          const table = tableContent(Array.from({ length: NEW_TABLE_COLUMNS }, () => ''), NEW_TABLE_BODY_ROWS);
          const content = isAtDocumentEnd ? [table, { type: 'paragraph' }] : [table];
          return chain().insertContentAt({ from, to }, content).setTextSelection(from + FIRST_CELL_TEXT_OFFSET).scrollIntoView().run();
        },
    };
  },
});
