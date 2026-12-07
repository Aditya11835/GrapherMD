// Editor commands that insert links: apply the link picker's choice to the selection or caret, and
// insert the link block for a newly created sub-page.

import type { Editor } from '@tiptap/core';
import { linkHrefBetween } from '../../core/linkPaths';
import { notify } from '../notifications';
import type { EditorHost, LinkTarget } from './types';

function hrefFor(target: LinkTarget, sourceFilePath: string): string | null {
  return target.kind === 'web' ? target.href : linkHrefBetween(sourceFilePath, target.filePath);
}

function labelFor(target: LinkTarget): string {
  return target.kind === 'web' ? target.href.replace(/^https?:\/\//i, '').replace(/\/$/, '') : target.title;
}

// Opens the link picker at the caret. With text selected the text becomes the link; inside a link the
// picker edits or removes it; otherwise the chosen page title or address is inserted as a new link.
export async function pickAndApplyLink(editor: Editor, host: EditorHost, sourceFilePath: string): Promise<void> {
  const { from, to, empty } = editor.state.selection;
  const currentHref = editor.isActive('link') ? String(editor.getAttributes('link').href ?? '') : null;
  const caret = editor.view.coordsAtPos(from);
  const selectedText = empty ? '' : editor.state.doc.textBetween(from, to, ' ');
  const choice = await host.pickLinkTarget({
    anchorRect: { top: caret.top, bottom: caret.bottom, left: caret.left },
    currentHref,
    initialQuery: currentHref ? '' : selectedText,
    sourceFilePath,
  });
  if (editor.isDestroyed) return;
  const chain = editor.chain().focus().setTextSelection({ from, to });
  if (!choice) {
    chain.run();
    return;
  }
  if (choice === 'remove') {
    chain.extendMarkRange('link').unsetLink().run();
    return;
  }
  const href = hrefFor(choice, sourceFilePath);
  if (!href) {
    notify('That page is on another drive, so it cannot be linked from here.', 'error');
    return;
  }
  if (currentHref !== null) chain.extendMarkRange('link').setLink({ href }).run();
  else if (!empty) chain.setLink({ href }).run();
  else chain.insertContent([{ type: 'text', text: labelFor(choice), marks: [{ type: 'link', attrs: { href } }] }, { type: 'text', text: ' ' }]).run();
}

// Inserts a sub-page block: the empty line where "/page" was typed becomes the link to the new page.
export async function insertSubPage(editor: Editor, host: EditorHost, sourceFilePath: string): Promise<void> {
  const subPage = await host.createSubPage(sourceFilePath);
  if (!subPage || editor.isDestroyed) return;
  const href = linkHrefBetween(sourceFilePath, subPage.filePath);
  if (!href) return;
  const linkText = { type: 'text', text: subPage.title, marks: [{ type: 'link', attrs: { href } }] };
  const { $from } = editor.state.selection;
  const isOnEmptyLine = $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;
  if (isOnEmptyLine) {
    editor.chain().focus().insertContent(linkText).insertContent({ type: 'paragraph' }).run();
    return;
  }
  editor.chain().focus().insertContentAt($from.after(), [{ type: 'paragraph', content: [linkText] }, { type: 'paragraph' }]).run();
}
