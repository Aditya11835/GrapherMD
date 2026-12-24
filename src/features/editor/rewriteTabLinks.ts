// Applies a link update (after a page moved or was renamed) to an open tab's editor without adding
// an undo step, keeping a clean tab clean. Covers link marks and the images and files attached to the page.

import type { Mark, Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import type { MarkdownLink } from '../../core/markdownText';
import { ATTACHMENT_LINK_ATTRIBUTES } from '../attachments';
import { setTabUnsaved } from '../document';
import { editorSessionFor, markSessionSaved } from './editorRegistry';

type RewriteLink = (link: MarkdownLink) => MarkdownLink | null;

// One change for the transaction, applied from the end of the document so positions stay valid.
type LinkChange = { position: number; apply: (transaction: Transaction) => void };

function linkMarkChange(node: ProseMirrorNode, position: number, mark: Mark, rewriteLink: RewriteLink): LinkChange | null {
  const rewritten = rewriteLink({ label: node.text ?? '', href: String(mark.attrs.href ?? '') });
  if (!rewritten) return null;
  return {
    position,
    apply: (transaction) => {
      const nextMark = mark.type.create({ ...mark.attrs, href: rewritten.href });
      const nextMarks = node.marks.map((existingMark) => (existingMark === mark ? nextMark : existingMark));
      transaction.replaceWith(position, position + node.nodeSize, node.type.schema.text(rewritten.label || (node.text ?? ''), nextMarks));
    },
  };
}

function attachmentChange(node: ProseMirrorNode, position: number, rewriteLink: RewriteLink): LinkChange | null {
  const attributes = ATTACHMENT_LINK_ATTRIBUTES[node.type.name];
  if (!attributes) return null;
  const label = String(node.attrs[attributes.labelAttribute] ?? '');
  const rewritten = rewriteLink({ label, href: String(node.attrs[attributes.hrefAttribute] ?? '') });
  if (!rewritten) return null;
  const nextAttributes = { ...node.attrs, [attributes.hrefAttribute]: rewritten.href, [attributes.labelAttribute]: rewritten.label || label };
  return { position, apply: (transaction) => transaction.setNodeMarkup(position, undefined, nextAttributes) };
}

function collectLinkChanges(doc: ProseMirrorNode, isLinkMark: (mark: Mark) => boolean, rewriteLink: RewriteLink): LinkChange[] {
  const changes: LinkChange[] = [];
  doc.descendants((node, position) => {
    const mark = node.isText ? node.marks.find(isLinkMark) : undefined;
    const change = mark ? linkMarkChange(node, position, mark, rewriteLink) : attachmentChange(node, position, rewriteLink);
    if (change) changes.push(change);
  });
  return changes;
}

// Applies a link update (after a page moved or was renamed) to an open tab without adding an undo
// step. A tab that had no unsaved changes stays that way, since the same update was written to disk.
export function rewriteTabLinks(tabId: string, rewriteLink: RewriteLink): void {
  const session = editorSessionFor(tabId);
  const linkType = session?.editor.schema.marks.link;
  if (!session || !linkType || session.editor.isDestroyed) return;
  const { editor } = session;
  const wasSaved = editor.state.doc.eq(session.savedDoc);
  const changes = collectLinkChanges(editor.state.doc, (mark) => mark.type === linkType, rewriteLink);
  if (changes.length === 0) return;

  const transaction = editor.state.tr;
  for (const change of changes.reverse()) change.apply(transaction);
  editor.view.dispatch(transaction.setMeta('addToHistory', false));
  if (!wasSaved) return;
  markSessionSaved(tabId, editor.state.doc);
  setTabUnsaved(tabId, false);
}
