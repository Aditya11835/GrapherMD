// Floating list of slash commands shown at the caret. Arrow keys move the selection and scroll it
// into view with a short ease; the mouse highlights rows, and only the wheel scrolls the list.

import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { floatingPositionNear } from '../../components';
import { revealRow, type ScrollAnimation } from './menuScroll';
import { setSlashSelectionFromPointer, useSlashMenuState } from './slashMenuStore';
import './slash-menu.css';

// Chromium sends a mousemove when content scrolls under a still pointer; only real movement counts.
function usePointerMoveFilter() {
  const lastPointerRef = useRef({ x: -1, y: -1 });
  return (event: MouseEvent) => {
    const { x, y } = lastPointerRef.current;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    return event.clientX !== x || event.clientY !== y;
  };
}

export function SlashMenu() {
  const { isOpen, items, selectedIndex, shouldRevealSelection, caretRect, selectItem } = useSlashMenuState();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ visibility: 'hidden' });
  const hasPointerMoved = usePointerMoveFilter();
  const scrollAnimationRef = useRef<ScrollAnimation>({ frameId: 0 });

  useLayoutEffect(() => {
    const menuElement = menuRef.current;
    if (!isOpen || !caretRect || !menuElement) return;
    setPosition(floatingPositionNear(caretRect, menuElement));
  }, [isOpen, caretRect, items.length]);

  useLayoutEffect(() => {
    const menuElement = menuRef.current;
    const selectedRow = menuElement?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!shouldRevealSelection || !menuElement || !selectedRow) return;
    revealRow(menuElement, selectedRow, scrollAnimationRef.current);
  }, [selectedIndex, items, shouldRevealSelection]);

  if (!isOpen || !caretRect) return null;

  return (
    <div ref={menuRef} className="slash-menu" style={position} role="listbox" aria-label="Insert a block">
      {items.length === 0 && <p className="slash-menu__empty">No matching blocks</p>}
      {items.map((item, index) => (
        <div
          key={item.id}
          role="option"
          aria-selected={index === selectedIndex}
          className="slash-menu__item"
          // Keeps focus (and the caret) in the editor while the mouse is used.
          onMouseDown={(event) => event.preventDefault()}
          onMouseMove={(event) => hasPointerMoved(event) && index !== selectedIndex && setSlashSelectionFromPointer(index)}
          onClick={() => selectItem?.(item)}
        >
          <span className="slash-menu__glyph" aria-hidden="true">{item.glyph}</span>
          <span className="slash-menu__text">
            <span className="slash-menu__title">{item.title}</span>
            <span className="slash-menu__description">{item.description}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
