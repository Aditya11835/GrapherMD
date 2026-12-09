// One tab's editor pane: reads the file once per tab session, prepares it for the editor, and shows
// the loaded editor (or an error). Hidden rather than unmounted when the tab is inactive.

import { useEffect, useState } from 'react';
import { fileSystem } from '../../adapters';
import { LoadedEditor } from './LoadedEditor';
import { contentForEditor, type EditorContentSource } from './pageMarkdown';
import type { EditorFileInfo, EditorHost } from './types';
import './code.css';
import './editor.css';
import './links.css';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; content: EditorContentSource; fileInfo: EditorFileInfo }
  | { status: 'failed'; message: string };

interface PageEditorProps {
  tabId: string;
  filePath: string;
  isActive: boolean;
  host: EditorHost;
}

// Mount with a key per tab session: the file is read once, and a rename of the open page
// (which changes filePath but not the session) does not reload it.
export function PageEditor({ tabId, filePath, isActive, host }: PageEditorProps) {
  const [initialFilePath] = useState(filePath);
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let isCurrent = true;
    const loadFile = async () => {
      try {
        const fileText = await fileSystem.readTextFile(initialFilePath);
        const fileInfo = host.describeFile(initialFilePath);
        if (isCurrent) setLoadState({ status: 'ready', content: contentForEditor(fileText, fileInfo), fileInfo });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The file could not be read.';
        if (isCurrent) setLoadState({ status: 'failed', message });
      }
    };
    void loadFile();
    return () => {
      isCurrent = false;
    };
  }, [initialFilePath, host]);

  return (
    <div className="page-editor-scroll" hidden={!isActive}>
      {loadState.status === 'failed' && (
        <section className="workspace__empty" role="alert">
          <p>This page could not be opened. {loadState.message}</p>
        </section>
      )}
      {loadState.status === 'ready' && (
        <LoadedEditor
          tabId={tabId}
          initialFilePath={initialFilePath}
          fileInfo={loadState.fileInfo}
          content={loadState.content}
          host={host}
        />
      )}
    </div>
  );
}
