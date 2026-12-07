// Builds the ProseMirror decorations that classify links (web, page, sub-page, missing) and mark
// paragraphs that hold only a sub-page link as sub-page blocks.

import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { LinkDescription } from './types';

type DescribeLink = (href: string) => LinkDescription;

function linkHrefOf(node: ProseMirrorNode): string | null {
  const linkMark = node.marks.find((mark) => mark.type.name === 'link');
  return typeof linkMark?.attrs.href === 'string' ? linkMark.attrs.href : null;
}

// A paragraph that holds nothing but one link to a child page is shown as a sub-page block, like /page creates.
function isSubPageParagraph(node: ProseMirrorNode, describeLink: DescribeLink): boolean {
  if (node.type.name !== 'paragraph' || node.childCount === 0) return false;
  const hrefs = new Set<string | null>();
  node.forEach((child) => hrefs.add(child.isText ? linkHrefOf(child) : null));
  const [onlyHref] = [...hrefs];
  return hrefs.size === 1 && typeof onlyHref === 'string' && describeLink(onlyHref).kind === 'subpage';
}

// Link styling depends on where a link goes (web, page, sub-page, missing page), which the document
// itself does not record, so it is added as decorations and recomputed when pages change.
export function buildLinkDecorations(doc: ProseMirrorNode, describeLink: DescribeLink): DecorationSet {
  const decorations: Decoration[] = [];
  doc.descendants((node, position) => {
    if (isSubPageParagraph(node, describeLink)) {
      decorations.push(Decoration.node(position, position + node.nodeSize, { class: 'subpage-block' }));
    }
    if (!node.isText) return true;
    const href = linkHrefOf(node);
    if (href === null) return false;
    const { kind, destination } = describeLink(href);
    decorations.push(Decoration.inline(position, position + node.nodeSize, { class: `link link--${kind}`, title: destination }));
    return false;
  });
  return DecorationSet.create(doc, decorations);
}
