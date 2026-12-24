// Keeps every table's first row the header and every other row plain cells, as a Markdown table is
// written. Rows moved, added, pasted, or deleted take the right kind of cell in the same undo step.

import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';

const headerRowKey = new PluginKey('tableHeaderRow');

function fixTableRows(transaction: Transaction, table: ProseMirrorNode, tablePosition: number): void {
  const { tableHeader, tableCell } = table.type.schema.nodes;
  if (!tableHeader || !tableCell) return;
  table.forEach((row, rowOffset, rowIndex) => {
    const expectedType = rowIndex === 0 ? tableHeader : tableCell;
    row.forEach((cell, cellOffset) => {
      if (cell.type !== expectedType) transaction.setNodeMarkup(tablePosition + 1 + rowOffset + 1 + cellOffset, expectedType, cell.attrs);
    });
  });
}

function fixAllTables(transaction: Transaction): void {
  transaction.doc.descendants((node, position) => {
    if (node.type.name === 'table') {
      fixTableRows(transaction, node, position);
      return false;
    }
    return !node.isTextblock;
  });
}

export const HeaderRow = Extension.create({
  name: 'tableHeaderRow',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: headerRowKey,
        appendTransaction: (transactions, _previousState, nextState) => {
          if (!transactions.some((transaction) => transaction.docChanged)) return null;
          const transaction = nextState.tr;
          fixAllTables(transaction);
          return transaction.docChanged ? transaction : null;
        },
      }),
    ];
  },
});
