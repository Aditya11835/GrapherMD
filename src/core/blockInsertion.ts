// Where a new block (table, image, file) goes in the document: it takes the place of the caret's empty
// line, or goes below the caret's block or the selected block. A line to keep writing on is added
// when nothing would follow the new block.

import type { EditorState } from '@tiptap/pm/state';
import { NodeSelection } from '@tiptap/pm/state';

export interface BlockInsertRange {
  from: number;
  to: number;
  // True when nothing follows the range, so the new block needs a line after it.
  isAtDocumentEnd: boolean;
}

export function blockInsertRange(state: EditorState): BlockInsertRange {
  const { selection, doc } = state;
  const withEnd = (from: number, to: number) => ({ from, to, isAtDocumentEnd: doc.resolve(to).nodeAfter === null });
  if (selection instanceof NodeSelection) return withEnd(selection.to, selection.to);
  const { $from } = selection;
  if ($from.depth === 0) return withEnd($from.pos, $from.pos);
  const isEmptyTextblock = $from.parent.isTextblock && $from.parent.content.size === 0;
  return isEmptyTextblock ? withEnd($from.before(), $from.after()) : withEnd($from.after(), $from.after());
}
