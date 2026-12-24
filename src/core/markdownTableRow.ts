// Markdown table text helpers: reads a typed row such as "| Name | Date |" into its cell texts, the
// way Obsidian turns a header row into a table, and writes and reads a cell's background color, kept
// as an HTML comment at the start of the cell so other Markdown apps show the table unchanged.

import { normalizeHexColor } from './colors';

const PIPE_ROW_PATTERN = /^\s*\|(.*)\|\s*$/;
const UNESCAPED_PIPE = /(?<!\\)\|/;

export function parsePipeRow(lineText: string): string[] | null {
  const innerText = PIPE_ROW_PATTERN.exec(lineText)?.[1];
  if (innerText === undefined) return null;
  const cellTexts = innerText.split(UNESCAPED_PIPE).map((cellText) => cellText.trim().replace(/\\\|/g, '|'));
  return cellTexts.some((cellText) => cellText.length > 0) ? cellTexts : null;
}

const CELL_COLOR_COMMENT_PATTERN = /^<!--\s*cell-color:\s*(#[0-9a-f]{3,6})\s*-->$/i;

export function cellColorComment(hexColor: string): string {
  return `<!--cell-color:${hexColor}-->`;
}

export function parseCellColorComment(html: string): string | null {
  const color = CELL_COLOR_COMMENT_PATTERN.exec(html.trim())?.[1];
  return color ? normalizeHexColor(color) : null;
}
