// One tab's editor once its file is loaded: the page title field, the TipTap editor, the code block
// Copy button, the table controls (row and column handles, "+" bars), and the page footer. Creates
// the editor with Markdown content and registers it for its tab.

import type { Editor } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import { useState, type MouseEvent } from 'react';
import { findTab, useTab } from '../document';
import { openTableLineMenu } from '../context-menu';
import { TableControls } from '../tables';
import { CodeBlockCopyButton } from './CodeBlockCopyButton';
import { createEditorExtensions } from './editorExtensions';
import type { EditorContentSource } from './pageMarkdown';
import { PageTitle } from './PageTitle';
import type { EditorFileInfo, EditorHost } from './types';
import { useEditorSession } from './useEditorSession';

interface LoadedEditorProps {
  tabId: string;
  initialFilePath: string;
  fileInfo: EditorFileInfo;
  content: EditorContentSource;
  host: EditorHost;
}

// Clicking the empty space below the last block continues the page there.
function continueBelowLastBlock(editor: Editor, event: MouseEvent<HTMLDivElement>): void {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  const lastNode = editor.state.doc.lastChild;
  const endsWithEmptyParagraph = lastNode?.type.name === 'paragraph' && lastNode.content.size === 0;
  if (endsWithEmptyParagraph) editor.commands.focus('end');
  else editor.chain().insertContentAt(editor.state.doc.content.size, { type: 'paragraph' }).focus('end').run();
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

  useEditorSession({ tabId, editor, content, fileInfo, host });
  const tab = useTab(tabId);

  return (
    <div className="page-editor-body" onMouseDown={(event) => continueBelowLastBlock(editor, event)}>
      <PageTitle
        title={tab?.title ?? fileInfo.title}
        isEditable={fileInfo.isVaultPage}
        onRename={(title) => host.renamePage(findTab(tabId)?.filePath ?? initialFilePath, title)}
        onLeaveDown={() => editor.commands.focus('start')}
      />
      <EditorContent editor={editor} className="page-editor" />
      <CodeBlockCopyButton editor={editor} />
      <TableControls editor={editor} onOpenLineMenu={openTableLineMenu} />
      {host.renderPageFooter(tabId)}
    </div>
  );
}
