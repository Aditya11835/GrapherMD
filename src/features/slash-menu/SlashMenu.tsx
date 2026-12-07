import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { setSlashSelection, useSlashMenuState, type CaretRect } from './slashMenuStore';
import './slash-menu.css';

const VIEWPORT_MARGIN = 8;
const CARET_GAP = 6;

// Opens below the caret, flips above it when there is no room, and never leaves the window.
function clampToViewport(caretRect: CaretRect, menuElement: HTMLElement): CSSProperties {
  const { offsetWidth: menuWidth, offsetHeight: menuHeight } = menuElement;
  const maxLeft = window.innerWidth - menuWidth - VIEWPORT_MARGIN;
  const left = Math.max(VIEWPORT_MARGIN, Math.min(caretRect.left, maxLeft));
  const fitsBelow = caretRect.bottom + CARET_GAP + menuHeight <= window.innerHeight - VIEWPORT_MARGIN;
  const preferredTop = fitsBelow ? caretRect.bottom + CARET_GAP : caretRect.top - CARET_GAP - menuHeight;
  const maxTop = window.innerHeight - menuHeight - VIEWPORT_MARGIN;
  return { left, top: Math.max(VIEWPORT_MARGIN, Math.min(preferredTop, maxTop)) };
}

export function SlashMenu() {
  const { isOpen, items, selectedIndex, caretRect, selectItem } = useSlashMenuState();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ visibility: 'hidden' });

  useLayoutEffect(() => {
    const menuElement = menuRef.current;
    if (!isOpen || !caretRect || !menuElement) return;
    setPosition(clampToViewport(caretRect, menuElement));
  }, [isOpen, caretRect, items.length]);

  useLayoutEffect(() => {
    menuRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, items]);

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
          onMouseMove={() => index !== selectedIndex && setSlashSelection(index)}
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
