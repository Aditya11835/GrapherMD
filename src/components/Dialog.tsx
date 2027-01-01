// Modal dialog primitive built on the native <dialog> element (focus trap, Escape, top layer),
// plus a DialogActions row for its buttons.

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';

interface DialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  // Extra class for the <dialog>, such as one that widens it for long text.
  className?: string;
  children: ReactNode;
}

// Native <dialog> gives a focus trap, Escape handling, and top-layer stacking without extra code.
export function Dialog({ isOpen, title, description, onClose, className, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialogElement = dialogRef.current;
    if (!dialogElement) return;
    if (isOpen && !dialogElement.open) dialogElement.showModal();
    if (!isOpen && dialogElement.open) dialogElement.close();
  }, [isOpen]);

  const closeOnBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={className ? `dialog ${className}` : 'dialog'}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onClick={closeOnBackdropClick}
    >
      {isOpen && (
        <div className="dialog__body">
          <h2 id={titleId} className="dialog__title">{title}</h2>
          {description && <p id={descriptionId} className="dialog__description">{description}</p>}
          {children}
        </div>
      )}
    </dialog>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="dialog__actions">{children}</div>;
}
