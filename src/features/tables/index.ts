// Public API of the tables feature: the Markdown table extensions for the editor, the hover controls
// (row and column handles, "+" edge bars), and the actions the menus offer inside a table.

import type { AnyExtension } from '@tiptap/core';
import { HeaderRow } from './headerRow';
import { MarkdownTableCommands } from './tableCommands';
import { TableKeys } from './tableKeys';
import { TABLE_NODES } from './tableNodes';
import './tables.css';

export const TABLE_EXTENSIONS: AnyExtension[] = [...TABLE_NODES, HeaderRow, TableKeys, MarkdownTableCommands];

export { TableControls } from './TableControls';
export type { OpenLineMenu } from './TableLineHandle';
export { isTableActive, tableActionGroups, tableLineActionGroups, type TableAction } from './tableActions';
export type { TableAxis } from './tableSelection';
