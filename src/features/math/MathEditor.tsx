// The math editor bubble: a TeX field with a live KaTeX preview and parse errors shown as you type.
// Inline math saves on Enter; display math takes several lines and saves on Ctrl+Enter. Escape
// cancels, and a press outside saves.

import katex from 'katex';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { floatingPositionNear, shortcutLabel, useOutsidePress } from '../../components';
import { cancelMathEdit, saveMathEdit, useMathEditorState, type MathEditRequest } from './mathEditorStore';
import './math.css';

type MathPreview = { kind: 'empty' } | { kind: 'rendered'; html: string } | { kind: 'error'; message: string };

function previewOf(latex: string, isDisplayMode: boolean): MathPreview {
  if (!latex.trim()) return { kind: 'empty' };
  try {
    return { kind: 'rendered', html: katex.renderToString(latex, { displayMode: isDisplayMode, throwOnError: true }) };
  } catch (error) {
    return { kind: 'error', message: error instanceof Error ? error.message.replace(/^KaTeX parse error: /, '') : 'This TeX could not be read.' };
  }
}

function isSaveKey(event: KeyboardEvent<HTMLTextAreaElement>, isDisplayMode: boolean): boolean {
  if (event.key !== 'Enter') return false;
  return isDisplayMode ? event.ctrlKey || event.metaKey : !event.shiftKey;
}

function MathPreviewPane({ preview }: { preview: MathPreview }) {
  if (preview.kind === 'empty') return <p className="math-editor__preview math-editor__preview--empty">Preview</p>;
  if (preview.kind === 'error') return <p className="math-editor__preview math-editor__preview--error" role="status">{preview.message}</p>;
  // KaTeX escapes the TeX it renders, and links and raw HTML are off by default (trust: false).
  return <div className="math-editor__preview" dangerouslySetInnerHTML={{ __html: preview.html }} />;
}

function OpenMathEditor({ request }: { request: MathEditRequest }) {
  const { initialLatex, isDisplayMode, anchorRect } = request;
  const [latex, setLatex] = useState(initialLatex);
  const editorRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });
  const preview = useMemo(() => previewOf(latex, isDisplayMode), [latex, isDisplayMode]);
  const latestLatex = useRef(latex);
  useLayoutEffect(() => {
    latestLatex.current = latex;
  }, [latex]);
  const [saveOnOutsidePress] = useState(() => () => saveMathEdit(latestLatex.current.trim()));
  useOutsidePress(editorRef, saveOnOutsidePress);

  useLayoutEffect(() => {
    if (editorRef.current) setPosition(floatingPositionNear(anchorRect, editorRef.current));
  }, [anchorRect, preview.kind]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelMathEdit();
      return;
    }
    if (!isSaveKey(event, isDisplayMode)) return;
    event.preventDefault();
    saveMathEdit(latex.trim());
  };

  const saveHint = isDisplayMode ? shortcutLabel('Enter') : 'Enter';
  return (
    <div ref={editorRef} className="math-editor" style={position} role="dialog" aria-label={isDisplayMode ? 'Edit math block' : 'Edit inline math'}>
      <textarea
        className="math-editor__input"
        autoFocus
        rows={isDisplayMode ? 3 : 1}
        value={latex}
        spellCheck={false}
        placeholder={isDisplayMode ? '\\int_0^1 x^2 \\, dx' : 'e^{i\\pi} + 1 = 0'}
        aria-label="TeX"
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setLatex(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <MathPreviewPane preview={preview} />
      <p className="math-editor__hint">
        {saveHint} to save, Esc to cancel{isDisplayMode ? ', Enter for a new line' : ''}
      </p>
    </div>
  );
}

export function MathEditor() {
  const { request, requestId } = useMathEditorState();
  if (!request) return null;
  return <OpenMathEditor key={requestId} request={request} />;
}
