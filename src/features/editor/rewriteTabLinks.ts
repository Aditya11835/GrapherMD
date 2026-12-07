// Applies a link update (after a page moved or was renamed) to an open tab's editor without adding
// an undo step, keeping a clean tab clean.

import type { Mark, Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { MarkdownLink } from '../../core/markdownText';
import { setTabUnsaved } from '../document';
import { editorSessionFor, markSessionSaved } from './editorRegistry';

interface LinkChange {
  from: number;
  to: number;
  node: ProseMirrorNode;
  mark: Mark;
  rewritten: MarkdownLink;
}

function collectLinkChanges(doc: ProseMirrorNode, isLinkMark: (mark: Mark) => boolean, rewriteLink: (link: MarkdownLink) => MarkdownLink | null) {
  const changes: LinkChange[] = [];
  doc.descendants((node, position) => {
    const mark = node.isText ? node.marks.find(isLinkMark) : undefined;
    if (!mark) return;
    const rewritten = rewriteLink({ label: node.text ?? '', href: String(mark.attrs.href ?? '') });
    if (rewritten) changes.push({ from: position, to: position + node.nodeSize, node, mark, rewritten });
  });
  return changes;
}

// Applies a link update (after a page moved or was renamed) to an open tab without adding an undo
// step. A tab that had no unsaved changes stays that way, since the same update was written to disk.
export function rewriteTabLinks(tabId: string, rewriteLink: (link: MarkdownLink) => MarkdownLink | null): void {
  const session = editorSessionFor(tabId);
  const linkType = session?.editor.schema.marks.link;
  if (!session || !linkType || session.editor.isDestroyed) return;
  const { editor } = session;
  const wasSaved = editor.state.doc.eq(session.savedDoc);
  const changes = collectLinkChanges(editor.state.doc, (mark) => mark.type === linkType, rewriteLink);
  if (changes.length === 0) return;

  const transaction = editor.state.tr;
  for (const { from, to, node, mark, rewritten } of changes.reverse()) {
    const nextMark = linkType.create({ ...mark.attrs, href: rewritten.href });
    const nextMarks = node.marks.map((existingMark) => (existingMark === mark ? nextMark : existingMark));
    transaction.replaceWith(from, to, editor.schema.text(rewritten.label || (node.text ?? ''), nextMarks));
  }
  editor.view.dispatch(transaction.setMeta('addToHistory', false));
  if (!wasSaved) return;
  markSessionSaved(tabId, editor.state.doc);
  setTabUnsaved(tabId, false);
}
