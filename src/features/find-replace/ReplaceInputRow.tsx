// The replace row of the find bar: the replacement field, Replace for the highlighted match, and
// Replace all. Enter replaces one match, Ctrl+Enter (Cmd+Enter on macOS) replaces all.

import type { Editor } from '@tiptap/core';
import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { shortcutLabel } from '../../components';
import { replaceActiveMatch, replaceAllMatches } from './findCommands';
import { setReplacementText } from './findBarStore';
import type { FindRow } from './types';

interface ReplaceInputRowProps {
  editor: Editor;
  replacement: string;
  canReplace: boolean;
  isRegex: boolean;
  focusRequest: { row: FindRow; requestId: number };
}

const keepFieldFocus = (event: MouseEvent) => event.preventDefault();

export function ReplaceInputRow({ editor, replacement, canReplace, isRegex, focusRequest }: ReplaceInputRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusRequest.row !== 'replace') return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusRequest]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) replaceAllMatches(editor, replacement);
    else replaceActiveMatch(editor, replacement);
  };

  return (
    <div className="find-bar__row">
      <div className="find-bar__field">
        <input
          ref={inputRef}
          className="find-bar__input"
          aria-label="Replace"
          placeholder={isRegex ? 'Replace ($1 for groups)' : 'Replace'}
          spellCheck={false}
          value={replacement}
          onChange={(event) => setReplacementText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <button
        type="button"
        className="find-bar__text-button"
        title="Replace the highlighted match (Enter)"
        disabled={!canReplace}
        onMouseDown={keepFieldFocus}
        onClick={() => replaceActiveMatch(editor, replacement)}
      >
        Replace
      </button>
      <button
        type="button"
        className="find-bar__text-button"
        title={`Replace all matches (${shortcutLabel('Enter')})`}
        disabled={!canReplace}
        onMouseDown={keepFieldFocus}
        onClick={() => replaceAllMatches(editor, replacement)}
      >
        Replace all
      </button>
    </div>
  );
}
