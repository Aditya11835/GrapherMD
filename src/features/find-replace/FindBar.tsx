// Find and replace bar floating over the active page. It follows the active tab's editor, and
// handles the bar-wide keys: Escape closes it (selecting the highlighted match) and Alt+C, Alt+W
// and Alt+R toggle match case, whole word, and regular expression.

import type { Editor } from '@tiptap/core';
import type { KeyboardEvent } from 'react';
import { ChevronDownIcon, ChevronRightIcon, IconButton, replaceShortcutLabel } from '../../components';
import type { TextSearchOptions } from '../../core/textSearch';
import { closeSearch } from './findCommands';
import { closeFindBar, toggleFindOption, toggleReplaceRow, useFindBarState } from './findBarStore';
import { FindInputRow } from './FindInputRow';
import { ReplaceInputRow } from './ReplaceInputRow';
import { useEditorFindState, useSearchSync } from './useFindSession';
import { useFindShortcuts } from './useFindShortcuts';
import './find-bar.css';

const OPTION_BY_KEY_CODE: Readonly<Record<string, keyof TextSearchOptions>> = {
  KeyC: 'isCaseSensitive',
  KeyW: 'isWholeWord',
  KeyR: 'isRegex',
};

function closeBar(editor: Editor): void {
  closeSearch(editor, true);
  closeFindBar();
  editor.commands.focus();
}

function handleBarKeyDown(event: KeyboardEvent, editor: Editor): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeBar(editor);
    return;
  }
  const isPlainAlt = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  const option = isPlainAlt ? OPTION_BY_KEY_CODE[event.code] : undefined;
  if (!option) return;
  event.preventDefault();
  toggleFindOption(option);
}

function OpenFindBar({ editor }: { editor: Editor }) {
  const { isReplaceVisible, query, replacement, options, focusRequest } = useFindBarState();
  const findState = useEditorFindState(editor);
  const toggleLabel = isReplaceVisible ? 'Hide replace' : `Show replace (${replaceShortcutLabel()})`;

  return (
    <div className="find-bar" role="search" aria-label="Find in page" onKeyDown={(event) => handleBarKeyDown(event, editor)}>
      <IconButton label={toggleLabel} className="find-bar__toggle" aria-expanded={isReplaceVisible} onClick={toggleReplaceRow}>
        {isReplaceVisible ? <ChevronDownIcon /> : <ChevronRightIcon />}
      </IconButton>
      <div className="find-bar__rows">
        <FindInputRow editor={editor} query={query} options={options} findState={findState} focusRequest={focusRequest} onClose={() => closeBar(editor)} />
        {isReplaceVisible && (
          <ReplaceInputRow
            editor={editor}
            replacement={replacement}
            canReplace={findState.matches.length > 0 && editor.isEditable}
            isRegex={options.isRegex}
            focusRequest={focusRequest}
          />
        )}
      </div>
    </div>
  );
}

interface FindBarProps {
  // The active tab's editor; the bar is hidden while no page is open.
  editor: Editor | null;
}

export function FindBar({ editor }: FindBarProps) {
  const { isOpen, query, options } = useFindBarState();
  useFindShortcuts(editor);
  useSearchSync(editor, isOpen, query, options);
  if (!editor || !isOpen) return null;
  return <OpenFindBar editor={editor} />;
}
