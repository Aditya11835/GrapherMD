// The find row of the find bar: the search field with match case, whole word, and regular
// expression toggles, the "3 of 12" count, previous and next buttons, and close.

import type { Editor } from '@tiptap/core';
import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { altShortcutLabel, ArrowDownIcon, ArrowUpIcon, CloseIcon, IconButton } from '../../components';
import type { TextSearchOptions } from '../../core/textSearch';
import { stepToMatch } from './findCommands';
import { setFindQueryText, toggleFindOption } from './findBarStore';
import { MAX_FIND_MATCHES } from './findMatches';
import type { FindRow, FindState } from './types';

interface FindInputRowProps {
  editor: Editor;
  query: string;
  options: TextSearchOptions;
  findState: FindState;
  focusRequest: { row: FindRow; requestId: number };
  onClose: () => void;
}

// Buttons in the bar must not take focus from the field being typed in.
const keepFieldFocus = (event: MouseEvent) => event.preventDefault();

function matchCountLabel({ pattern, matches, activeIndex }: FindState): string {
  if (pattern.kind === 'empty') return '';
  if (pattern.kind === 'invalid') return 'Invalid pattern';
  if (matches.length === 0) return 'No results';
  const total = matches.length >= MAX_FIND_MATCHES ? `${MAX_FIND_MATCHES}+` : String(matches.length);
  return `${activeIndex + 1} of ${total}`;
}

interface OptionToggleProps {
  label: string;
  isPressed: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function OptionToggle({ label, isPressed, onToggle, children }: OptionToggleProps) {
  return (
    <button type="button" className="find-bar__option" aria-label={label} title={label} aria-pressed={isPressed} onMouseDown={keepFieldFocus} onClick={onToggle}>
      {children}
    </button>
  );
}

function OptionToggles({ options }: { options: TextSearchOptions }) {
  return (
    <div className="find-bar__options">
      <OptionToggle label={`Match case (${altShortcutLabel('C')})`} isPressed={options.isCaseSensitive} onToggle={() => toggleFindOption('isCaseSensitive')}>
        Aa
      </OptionToggle>
      <OptionToggle label={`Match whole word (${altShortcutLabel('W')})`} isPressed={options.isWholeWord} onToggle={() => toggleFindOption('isWholeWord')}>
        <span className="find-bar__word-glyph">ab</span>
      </OptionToggle>
      <OptionToggle label={`Use regular expression (${altShortcutLabel('R')})`} isPressed={options.isRegex} onToggle={() => toggleFindOption('isRegex')}>
        .*
      </OptionToggle>
    </div>
  );
}

export function FindInputRow({ editor, query, options, findState, focusRequest, onClose }: FindInputRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasMatches = findState.matches.length > 0;

  useEffect(() => {
    if (focusRequest.row !== 'find') return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusRequest]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    stepToMatch(editor, event.shiftKey ? -1 : 1);
  };

  return (
    <div className="find-bar__row">
      <div className="find-bar__field" data-invalid={findState.pattern.kind === 'invalid' || undefined}>
        <input
          ref={inputRef}
          className="find-bar__input"
          aria-label="Find"
          placeholder="Find"
          spellCheck={false}
          value={query}
          onChange={(event) => setFindQueryText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <OptionToggles options={options} />
      </div>
      <span className="find-bar__count" aria-live="polite" title={findState.pattern.kind === 'invalid' ? findState.pattern.message : undefined}>
        {matchCountLabel(findState)}
      </span>
      <IconButton label="Previous match (Shift+Enter)" disabled={!hasMatches} onMouseDown={keepFieldFocus} onClick={() => stepToMatch(editor, -1)}>
        <ArrowUpIcon />
      </IconButton>
      <IconButton label="Next match (Enter)" disabled={!hasMatches} onMouseDown={keepFieldFocus} onClick={() => stepToMatch(editor, 1)}>
        <ArrowDownIcon />
      </IconButton>
      <IconButton label="Close (Escape)" onClick={onClose}>
        <CloseIcon />
      </IconButton>
    </div>
  );
}
