// Reads and writes Markdown tables with cell colors. A colored cell starts with an HTML comment such as
// <!--cell-color:#fdecc8-->, which other Markdown apps hide. The first row is always the header, and a
// line break in a cell is written as <br>.

import type { JSONContent, MarkdownRendererHelpers, MarkdownToken } from '@tiptap/core';
import { cellColorComment, parseCellColorComment } from '../../core/markdownTableRow';

const MIN_COLUMN_WIDTH = 3;

interface CellToken {
  tokens?: MarkdownToken[];
  [key: string]: unknown;
}

// The cell without its color comment, and the color it named.
function withoutColorComment(cell: CellToken): { cell: CellToken; color: string | null } {
  const [firstToken, ...restTokens] = cell.tokens ?? [];
  const color = firstToken?.type === 'html' ? parseCellColorComment(String(firstToken.raw ?? '')) : null;
  if (!color) return { cell, color: null };
  const [nextToken, ...laterTokens] = restTokens;
  const trimmedTokens = nextToken?.type === 'text' ? [{ ...nextToken, text: String(nextToken.text ?? '').trimStart() }, ...laterTokens] : restTokens;
  return { cell: { ...cell, tokens: trimmedTokens }, color };
}

export interface ColoredTableToken {
  token: MarkdownToken;
  // colors[row][column], with row 0 the header.
  colors: (string | null)[][];
}

export function takeCellColors(token: MarkdownToken): ColoredTableToken {
  const headerCells: CellToken[] = Array.isArray(token.header) ? token.header : [];
  const bodyRows: CellToken[][] = Array.isArray(token.rows) ? token.rows : [];
  const header = headerCells.map(withoutColorComment);
  const rows = bodyRows.map((row) => row.map(withoutColorComment));
  return {
    token: { ...token, header: header.map(({ cell }) => cell), rows: rows.map((row) => row.map(({ cell }) => cell)) },
    colors: [header.map(({ color }) => color), ...rows.map((row) => row.map(({ color }) => color))],
  };
}

export function applyCellColors(table: JSONContent, colors: (string | null)[][]): JSONContent {
  const rows = (table.content ?? []).map((row, rowIndex) => ({
    ...row,
    content: (row.content ?? []).map((cell, columnIndex) => {
      const color = colors[rowIndex]?.[columnIndex];
      return color ? { ...cell, attrs: { ...cell.attrs, background: color } } : cell;
    }),
  }));
  return { ...table, content: rows };
}

function escapePipes(text: string): string {
  return text.replace(/\\.|\|/g, (match) => (match === '|' ? '\\|' : match));
}

function cellMarkdown(cell: JSONContent, helpers: MarkdownRendererHelpers): string {
  const rendered = helpers.renderChildren(cell.content ?? []);
  const text = escapePipes(rendered.replace(/[ \t]*\r?\n[ \t]*/g, '<br>').replace(/\s+/g, ' ').trim());
  const color = typeof cell.attrs?.background === 'string' ? cell.attrs.background : null;
  return color ? `${cellColorComment(color)}${text}` : text;
}

function separatorFor(width: number, alignment: unknown): string {
  const dashes = '-'.repeat(width);
  if (alignment === 'left') return `:${dashes.slice(1)}`;
  if (alignment === 'right') return `${dashes.slice(1)}:`;
  if (alignment === 'center') return `:${dashes.slice(2)}:`;
  return dashes;
}

export function renderMarkdownTable(table: JSONContent, helpers: MarkdownRendererHelpers): string {
  const rows = table.content ?? [];
  const cellTexts = rows.map((row) => (row.content ?? []).map((cell) => cellMarkdown(cell, helpers)));
  const columnCount = Math.max(0, ...cellTexts.map((row) => row.length));
  if (columnCount === 0) return '';
  const columns = Array.from({ length: columnCount }, (_, columnIndex) => columnIndex);
  const widths = columns.map((columnIndex) => Math.max(MIN_COLUMN_WIDTH, ...cellTexts.map((row) => (row[columnIndex] ?? '').length)));
  const alignments = columns.map((columnIndex) => rows.map((row) => row.content?.[columnIndex]?.attrs?.align).find(Boolean));
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`;
  const padded = (row: string[]) => line(columns.map((columnIndex) => (row[columnIndex] ?? '').padEnd(widths[columnIndex] ?? MIN_COLUMN_WIDTH)));
  const [headerRow = [], ...bodyRows] = cellTexts;
  const separator = line(columns.map((columnIndex) => separatorFor(widths[columnIndex] ?? MIN_COLUMN_WIDTH, alignments[columnIndex])));
  return [padded(headerRow), separator, ...bodyRows.map(padded)].join('\n');
}
