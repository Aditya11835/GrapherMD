// The Styles submenu: bold, italic, strikethrough, underline, and inline code (checked when the
// whole selection has them), Color for text and background colors, and Clear formatting. With no
// selection they apply to what is typed next.

import type { Editor } from '@tiptap/core';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { shortcutLabel } from '../../components';
import { openColorMenu } from '../text-color';
import { MenuItem } from './MenuItem';
import { focusMenuItem } from './menuKeyboard';
import { submenuPositionBeside } from './menuPlacement';
import { clearFormatting, hasAnyStyle, STYLE_ACTIONS, toggleStyle } from './styleActions';

interface StylesSubmenuProps {
  editor: Editor;
  anchorElement: HTMLElement;
  shouldFocusFirstItem: boolean;
  onChoose: (action: () => void) => void;
}

export function StylesSubmenu({ editor, anchorElement, shouldFocusFirstItem, onChoose }: StylesSubmenuProps) {
  const submenuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });
  // Read once: the selection cannot change while the menu holds focus.
  const [activeMarkNames] = useState(() => new Set(STYLE_ACTIONS.filter((action) => editor.isActive(action.markName)).map((action) => action.markName)));
  const [canClearFormatting] = useState(() => hasAnyStyle(editor));

  useLayoutEffect(() => {
    const submenuElement = submenuRef.current;
    if (!submenuElement) return;
    setPosition(submenuPositionBeside(anchorElement.getBoundingClientRect(), submenuElement));
    if (shouldFocusFirstItem) focusMenuItem(submenuElement, 'first');
  }, [anchorElement, shouldFocusFirstItem]);

  return (
    <div ref={submenuRef} className="context-menu context-menu--submenu" style={position} role="menu" aria-label="Styles">
      {STYLE_ACTIONS.map((action) => (
        <MenuItem
          key={action.markName}
          label={action.label}
          glyph={action.glyph}
          glyphClassName={`context-menu__glyph--${action.markName}`}
          shortcut={shortcutLabel(action.shortcutKey, action.isShortcutShifted)}
          isChecked={activeMarkNames.has(action.markName)}
          onChoose={() => onChoose(() => toggleStyle(editor, action.markName))}
        />
      ))}
      <div role="separator" className="context-menu__separator" />
      <MenuItem
        label="Color"
        glyph="A"
        glyphClassName="context-menu__glyph--color"
        shortcut={shortcutLabel('H', true)}
        onChoose={() => onChoose(() => openColorMenu(editor))}
      />
      <MenuItem
        label="Clear formatting"
        glyph="Tx"
        glyphClassName="context-menu__glyph--clear"
        isDisabled={!canClearFormatting}
        onChoose={() => onChoose(() => clearFormatting(editor))}
      />
    </div>
  );
}
