// The color menu, opened beside the selection: pick a common text or background color (or, for table
// cells, the cell color), return to the default, or choose any custom color by picker or RGB hex
// code. Arrow keys move between rows; Escape or a press outside closes it.

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { floatingPositionNear, useOutsidePress } from '../../components';
import { activeColorOf, applyColor } from './colorCommands';
import { closeColorMenu, useColorMenuState } from './colorMenuStore';
import { ColorRows } from './ColorRows';
import { CustomColorPanel } from './CustomColorPanel';
import type { ColorMenuRequest, ColorSection } from './types';
import './color-menu.css';

const ROW_SELECTOR = '.color-menu__item';

function moveRowFocus(menuElement: HTMLElement, step: 1 | -1): void {
  const rows = [...menuElement.querySelectorAll<HTMLButtonElement>(ROW_SELECTOR)];
  if (rows.length === 0) return;
  const focusedIndex = rows.findIndex((row) => row === document.activeElement);
  const nextIndex = focusedIndex < 0 ? (step === 1 ? 0 : rows.length - 1) : (focusedIndex + step + rows.length) % rows.length;
  rows[nextIndex]?.focus();
}

function useMenuPlacement(request: ColorMenuRequest, customSection: ColorSection | null) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    const menuElement = menuRef.current;
    if (!menuElement) return;
    setPosition(floatingPositionNear(request.anchorRect, menuElement));
    if (!customSection) menuElement.querySelector<HTMLButtonElement>(`${ROW_SELECTOR}[aria-checked='true']`)?.focus();
  }, [request, customSection]);
  return { menuRef, position };
}

function sectionsFor({ editor, cellColor }: ColorMenuRequest): ColorSection[] {
  if (cellColor) return [{ key: 'cell', title: 'Cell color', palette: 'background', ...cellColor }];
  return [
    { key: 'text', title: 'Text color', palette: 'text', activeColor: activeColorOf(editor, 'text'), apply: (color) => applyColor(editor, 'text', color) },
    { key: 'background', title: 'Background color', palette: 'background', activeColor: activeColorOf(editor, 'background'), apply: (color) => applyColor(editor, 'background', color) },
  ];
}

function OpenColorMenu({ request }: { request: ColorMenuRequest }) {
  const { editor } = request;
  const [customSection, setCustomSection] = useState<ColorSection | null>(null);
  // Read once: the menu holds focus, so the selection cannot change while it is open.
  const [sections] = useState(() => sectionsFor(request));
  const { menuRef, position } = useMenuPlacement(request, customSection);
  useOutsidePress(menuRef, closeColorMenu);

  const choose = (section: ColorSection, color: string | null) => {
    closeColorMenu();
    section.apply(color);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeColorMenu();
      editor.commands.focus();
      return;
    }
    if (customSection || !menuRef.current) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    moveRowFocus(menuRef.current, event.key === 'ArrowDown' ? 1 : -1);
  };

  return (
    <div ref={menuRef} className="color-menu" style={position} role="menu" aria-label="Color" onKeyDown={handleKeyDown}>
      {customSection ? (
        <CustomColorPanel
          target={customSection.palette}
          title={customSection.title}
          activeColor={customSection.activeColor}
          onApply={(color) => choose(customSection, color)}
          onBack={() => setCustomSection(null)}
        />
      ) : (
        <ColorRows sections={sections} onChoose={choose} onCustom={setCustomSection} />
      )}
    </div>
  );
}

export function ColorMenu() {
  const { request, requestId } = useColorMenuState();
  if (!request) return null;
  return <OpenColorMenu key={requestId} request={request} />;
}
