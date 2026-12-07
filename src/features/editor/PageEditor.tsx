import { useEffect, useState } from 'react';
import { fileSystem } from '../../adapters';
import { splitFrontMatter, type MarkdownFileParts } from '../../core/markdownFile';
import { LoadedEditor } from './LoadedEditor';
import type { EditorHost } from './types';
import './editor.css';

type LoadState = { status: 'loading' } | { status: 'ready'; fileParts: MarkdownFileParts } | { status: 'failed'; message: string };

interface PageEditorProps {
  filePath: string;
  host: EditorHost;
}

// Mount with a key per document session: the file is read once, and a rename of the open page
// (which changes filePath but not the session) does not reload it.
export function PageEditor({ filePath, host }: PageEditorProps) {
  const [initialFilePath] = useState(filePath);
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let isCurrent = true;
    const loadFile = async () => {
      try {
        const fileText = await fileSystem.readTextFile(initialFilePath);
        if (isCurrent) setLoadState({ status: 'ready', fileParts: splitFrontMatter(fileText) });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The file could not be read.';
        if (isCurrent) setLoadState({ status: 'failed', message });
      }
    };
    void loadFile();
    return () => {
      isCurrent = false;
    };
  }, [initialFilePath]);

  if (loadState.status === 'loading') return null;
  if (loadState.status === 'failed') {
    return (
      <section className="workspace__empty" role="alert">
        <p>This page could not be opened. {loadState.message}</p>
      </section>
    );
  }
  return (
    <div className="page-editor-scroll">
      <LoadedEditor fileParts={loadState.fileParts} host={host} />
    </div>
  );
}
