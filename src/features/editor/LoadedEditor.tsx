import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useState, type MouseEvent } from 'react';
import { findTab, useTab } from '../document';
import { createEditorExtensions } from './editorExtensions';
import { registerEditorSession, unregisterEditorSession } from './editorRegistry';
import { REFRESH_LINKS_META } from './linkBehavior';
import type { EditorContentSource } from './pageMarkdown';
import { PageTitle } from './PageTitle';
import type { EditorFileInfo, EditorHost } from './types';
import { useUnsavedTracking } from './useUnsavedTracking';

interface LoadedEditorProps {
  tabId: string;
  initialFilePath: string;
  fileInfo: EditorFileInfo;
  content: EditorContentSource;
  host: EditorHost;
}

export function LoadedEditor({ tabId, initialFilePath, fileInfo, content, host }: LoadedEditorProps) {
  // Extensions are fixed for the editor's lifetime; the host is expected to be a stable object.
  const [extensions] = useState(() =>
    createEditorExtensions({
      host,
      getSourceFilePath: () => findTab(tabId)?.filePath ?? initialFilePath,
      isVaultPage: fileInfo.isVaultPage,
    }),
  );
  const editor = useEditor({
    extensions,
    content: content.markdown,
    contentType: 'markdown',
    immediatelyRender: true,
    // Typing must not re-render React; the toolbar reads editor state through its own selectors.
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'page-editor__content', 'aria-label': 'Page content', spellcheck: 'true' } },
  });

  useEffect(() => {
    registerEditorSession(tabId, { editor, frontMatter: content.frontMatter, savedDoc: editor.state.doc, isVaultPage: fileInfo.isVaultPage });
    return () => unregisterEditorSession(tabId, editor);
  }, [editor, tabId, content.frontMatter, fileInfo.isVaultPage]);

  // Link styles depend on which pages exist, so they are recomputed when pages change.
  useEffect(
    () => host.subscribeToLinkTargets(() => !editor.isDestroyed && editor.view.dispatch(editor.state.tr.setMeta(REFRESH_LINKS_META, true))),
    [editor, host],
  );

  useUnsavedTracking(editor, tabId);
  const tab = useTab(tabId);

  // Clicking the empty space below the last block continues the page there.
  const continueBelow = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    const lastNode = editor.state.doc.lastChild;
    const endsWithEmptyParagraph = lastNode?.type.name === 'paragraph' && lastNode.content.size === 0;
    if (endsWithEmptyParagraph) editor.commands.focus('end');
    else editor.chain().insertContentAt(editor.state.doc.content.size, { type: 'paragraph' }).focus('end').run();
  };

  return (
    <div className="page-editor-body" onMouseDown={continueBelow}>
      <PageTitle
        title={tab?.title ?? fileInfo.title}
        isEditable={fileInfo.isVaultPage}
        onRename={(title) => host.renamePage(findTab(tabId)?.filePath ?? initialFilePath, title)}
        onLeaveDown={() => editor.commands.focus('start')}
      />
      <EditorContent editor={editor} className="page-editor" />
      {host.renderPageFooter(tabId)}
    </div>
  );
}
