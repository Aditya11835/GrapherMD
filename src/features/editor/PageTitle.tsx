// Large title field at the top of a page. For vault pages the title is the file name, so
// committing a new title renames the file; for other files it is read-only.

import { useState, type KeyboardEvent } from 'react';

interface PageTitleProps {
  title: string;
  isEditable: boolean;
  onRename: (title: string) => Promise<void>;
  onLeaveDown: () => void;
}

// The page title is the file name: committing a new title renames the file (Enter or leaving the field).
export function PageTitle({ title, isEditable, onRename, onLeaveDown }: PageTitleProps) {
  // The draft belongs to the title it was started from; a rename from elsewhere replaces it.
  const [draft, setDraft] = useState({ baseTitle: title, text: title });
  const draftTitle = draft.baseTitle === title ? draft.text : title;
  const setDraftTitle = (text: string) => setDraft({ baseTitle: title, text });

  const commit = async () => {
    const trimmedTitle = draftTitle.replace(/\s+/g, ' ').trim();
    if (!trimmedTitle || trimmedTitle === title) {
      setDraftTitle(title);
      return;
    }
    await onRename(trimmedTitle);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      setDraftTitle(title);
      event.currentTarget.blur();
    }
    const isAtEnd = event.currentTarget.selectionStart === event.currentTarget.value.length;
    if (event.key === 'Enter' || (event.key === 'ArrowDown' && isAtEnd)) {
      event.preventDefault();
      onLeaveDown();
    }
  };

  return (
    <textarea
      className="page-title"
      aria-label="Page title"
      rows={1}
      value={draftTitle}
      readOnly={!isEditable}
      title={isEditable ? undefined : 'Files outside your vaults keep their file name as the title.'}
      spellCheck
      onChange={(event) => setDraftTitle(event.target.value.replace(/\n/g, ' '))}
      onKeyDown={handleKeyDown}
      onBlur={() => void commit()}
    />
  );
}
