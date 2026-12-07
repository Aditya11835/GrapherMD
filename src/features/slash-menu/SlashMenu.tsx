// Floating list of slash commands shown at the caret.

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { floatingPositionNear } from '../../components';
import { setSlashSelection, useSlashMenuState } from './slashMenuStore';
import './slash-menu.css';

export function SlashMenu() {
  const { isOpen, items, selectedIndex, caretRect, selectItem } = useSlashMenuState();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ visibility: 'hidden' });

  useLayoutEffect(() => {
    const menuElement = menuRef.current;
    if (!isOpen || !caretRect || !menuElement) return;
    setPosition(floatingPositionNear(caretRect, menuElement));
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
