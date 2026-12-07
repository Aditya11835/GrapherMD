// Inline text field for renaming a page in the tree; Enter commits, Escape cancels.

import { useRef, type KeyboardEvent } from 'react';

interface RenameInputProps {
  currentTitle: string;
  onCommit: (newTitle: string) => void;
  onCancel: () => void;
}

export function RenameInput({ currentTitle, onCommit, onCancel }: RenameInputProps) {
  const hasSettledRef = useRef(false);

  // Enter and the blur that follows would both fire; only the first one counts.
  const settle = (newTitle: string | null) => {
    if (hasSettledRef.current) return;
    hasSettledRef.current = true;
    const trimmedTitle = newTitle?.trim();
    if (!trimmedTitle || trimmedTitle === currentTitle) {
      onCancel();
      return;
    }
    onCommit(trimmedTitle);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') settle(event.currentTarget.value);
    if (event.key === 'Escape') settle(null);
  };

  return (
    <input
      className="page-row__rename"
      aria-label={`New name for ${currentTitle}`}
      defaultValue={currentTitle}
      autoFocus
      onFocus={(event) => event.target.select()}
      onKeyDown={handleKeyDown}
      onBlur={(event) => settle(event.target.value)}
    />
  );
}
