// Table nodes limited to what a Markdown table can hold: one line of text per cell, a header row, a
// per-column alignment, and (kept in a comment, see tableMarkdown.ts) a background color per cell.

import type { AnyExtension, JSONContent } from '@tiptap/core';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { normalizeHexColor, readableInkOn } from '../../core/colors';
import { applyCellColors, renderMarkdownTable, takeCellColors } from './tableMarkdown';

const SINGLE_LINE_CELL = 'paragraph';

function cellBackgroundAttributes(background: unknown): Record<string, string> {
  if (typeof background !== 'string') return {};
  const ink = readableInkOn(background);
  return { 'data-background': background, style: `background-color: ${background}`, ...(ink ? { 'data-ink': ink } : {}) };
}

const backgroundAttribute = {
  background: {
    default: null,
    parseHTML: (element: HTMLElement) => normalizeHexColor(element.getAttribute('data-background') ?? ''),
    renderHTML: (attributes: Record<string, unknown>) => cellBackgroundAttributes(attributes.background),
  },
};

const MarkdownTableCell = TableCell.extend({
  content: SINGLE_LINE_CELL,
  addAttributes() {
    return { ...this.parent?.(), ...backgroundAttribute };
  },
});

const MarkdownTableHeader = TableHeader.extend({
  content: SINGLE_LINE_CELL,
  addAttributes() {
    return { ...this.parent?.(), ...backgroundAttribute };
  },
});

const MarkdownTable = Table.extend({
  parseMarkdown(token, helpers) {
    const { token: plainToken, colors } = takeCellColors(token);
    const table = this.parent?.(plainToken, helpers);
    if (!table || Array.isArray(table) || 'mark' in table) return table ?? [];
    return applyCellColors(table as JSONContent, colors);
  },
  renderMarkdown: (node, helpers) => renderMarkdownTable(node, helpers),
});

export const TABLE_NODES: AnyExtension[] = [
  // Column widths cannot be saved in Markdown, so columns are sized by their content, not dragged.
  MarkdownTable.configure({ resizable: false, renderWrapper: true, HTMLAttributes: { class: 'markdown-table' } }),
  TableRow,
  MarkdownTableHeader,
  MarkdownTableCell,
];
