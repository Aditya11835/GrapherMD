import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useState } from 'react';
import type { MarkdownFileParts } from '../../core/markdownFile';
import { registerActiveEditor, unregisterActiveEditor } from './activeEditorStore';
import { createEditorExtensions } from './editorExtensions';
import type { EditorHost } from './types';
import { useUnsavedTracking } from './useUnsavedTracking';

interface LoadedEditorProps {
  fileParts: MarkdownFileParts;
  host: EditorHost;
}

export function LoadedEditor({ fileParts, host }: LoadedEditorProps) {
  // Extensions are fixed for the editor's lifetime; the host is expected to be a stable object.
  const [extensions] = useState(() => createEditorExtensions(host));
  const editor = useEditor({
    extensions,
    content: fileParts.body,
    contentType: 'markdown',
    immediatelyRender: true,
    // Typing must not re-render React; the toolbar reads editor state through its own selectors.
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'page-editor__content', 'aria-label': 'Page content', spellcheck: 'true' } },
  });

  useEffect(() => {
    registerActiveEditor(editor, fileParts.frontMatter);
    return () => unregisterActiveEditor(editor);
  }, [editor, fileParts.frontMatter]);

  useUnsavedTracking(editor);

  return <EditorContent editor={editor} className="page-editor" />;
}
