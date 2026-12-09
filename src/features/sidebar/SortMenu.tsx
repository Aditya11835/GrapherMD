// The Sort pages button and its dropdown: name A to Z or Z to A, or last edit newest or oldest
// first. Arrow keys move between choices, Enter picks one, and Escape closes the list.

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { CheckIcon, floatingPositionNear, HintButton, SortIcon, useOutsidePress, type AnchorRect } from '../../components';
import type { PageSortOrder } from '../../core/pageTree';
import { setPageSortOrder, usePageSortOrder } from './pageTreeStore';
import './sort-menu.css';

const SORT_CHOICES: { sortOrder: PageSortOrder; label: string }[] = [
  { sortOrder: 'title-ascending', label: 'Name (A to Z)' },
  { sortOrder: 'title-descending', label: 'Name (Z to A)' },
  { sortOrder: 'edited-newest', label: 'Edited (newest first)' },
  { sortOrder: 'edited-oldest', label: 'Edited (oldest first)' },
];

function moveFocus(listElement: HTMLElement, step: 1 | -1): void {
  const choices = [...listElement.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
  const currentIndex = choices.findIndex((choice) => choice === document.activeElement);
  choices[(currentIndex + step + choices.length) % choices.length]?.focus();
}

function handleSortMenuKey(event: KeyboardEvent<HTMLDivElement>, onClose: (shouldRefocusButton: boolean) => void): void {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    moveFocus(event.currentTarget, event.key === 'ArrowDown' ? 1 : -1);
  }
  if (event.key === 'Escape' || event.key === 'Tab') {
    event.preventDefault();
    onClose(true);
  }
}

interface SortChoicesProps {
  anchorRect: AnchorRect;
  onClose: (shouldRefocusButton: boolean) => void;
}

function SortChoices({ anchorRect, onClose }: SortChoicesProps) {
  const sortOrder = usePageSortOrder();
  const listRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });

  useLayoutEffect(() => {
    const listElement = listRef.current;
    if (!listElement) return;
    setPosition(floatingPositionNear(anchorRect, listElement));
    listElement.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [anchorRect]);

  return (
    <div ref={listRef} className="sort-menu" style={position} role="menu" aria-label="Sort pages" onKeyDown={(event) => handleSortMenuKey(event, onClose)}>
      {SORT_CHOICES.map((choice) => (
        <button
          key={choice.sortOrder}
          type="button"
          role="menuitemradio"
          aria-checked={choice.sortOrder === sortOrder}
          className="sort-menu__choice"
          onMouseEnter={(event) => event.currentTarget.focus()}
          onClick={() => {
            setPageSortOrder(choice.sortOrder);
            onClose(true);
          }}
        >
          <span>{choice.label}</span>
          {choice.sortOrder === sortOrder && <CheckIcon className="sort-menu__check" />}
        </button>
      ))}
    </div>
  );
}

export function SortMenuButton({ isDisabled }: { isDisabled: boolean }) {
  const controlRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null);

  const close = useCallback((shouldRefocusButton: boolean) => {
    setAnchorRect(null);
    if (shouldRefocusButton) buttonRef.current?.focus();
  }, []);
  const closeOnOutsidePress = useCallback(() => close(false), [close]);
  useOutsidePress(controlRef, closeOnOutsidePress);

  const toggle = () => {
    const buttonRect = buttonRef.current?.getBoundingClientRect();
    setAnchorRect(anchorRect || !buttonRect ? null : { top: buttonRect.top, bottom: buttonRect.bottom, left: buttonRect.left });
  };

  return (
    <div ref={controlRef} className="sort-menu-control">
      <HintButton ref={buttonRef} hint="Sort pages" aria-haspopup="menu" aria-expanded={anchorRect !== null} disabled={isDisabled} onClick={toggle}>
        <SortIcon />
      </HintButton>
      {anchorRect && <SortChoices anchorRect={anchorRect} onClose={close} />}
    </div>
  );
}
