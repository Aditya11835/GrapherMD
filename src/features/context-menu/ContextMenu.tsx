// The app's right-click menu: Undo, Redo, Cut, Copy, Paste, and Select all, plus a Styles submenu
// in the editor (for the selection, or for what is typed next). Opens at the pointer, works with the mouse or the keyboard, and closes
// on an outside press, scroll, or Escape.

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from 'react';
import { floatingPositionNear, useOutsidePress } from '../../components';
import { closeContextMenu, useContextMenuState } from './contextMenuStore';
import { editorMenuCommands } from './editorCommands';
import { fieldMenuCommands } from './fieldCommands';
import { focusMenuItem, handleMenuKey } from './menuKeyboard';
import { MenuItem } from './MenuItem';
import { StylesSubmenu } from './StylesSubmenu';
import type { ContextMenuRequest, ContextMenuTarget, MenuCommand } from './types';
import { useFieldContextMenu } from './useFieldContextMenu';
import './context-menu.css';

const MENU_SELECTOR = '.context-menu';

// "keyboard" opens move focus into the submenu; "pointer" opens leave it on the hovered row.
type SubmenuState = 'closed' | 'pointer' | 'keyboard';

function commandsFor(target: ContextMenuTarget): MenuCommand[][] {
  return target.kind === 'editor' ? editorMenuCommands(target.editor) : fieldMenuCommands(target);
}

function returnFocusTo(target: ContextMenuTarget): void {
  if (target.kind === 'editor') target.editor.commands.focus();
  if (target.kind === 'text-field') target.field.focus();
}

function chooseAndClose(action: () => void): void {
  closeContextMenu();
  action();
}

function useCloseOnViewportChange(): void {
  useEffect(() => {
    window.addEventListener('blur', closeContextMenu);
    window.addEventListener('resize', closeContextMenu);
    document.addEventListener('scroll', closeContextMenu, true);
    return () => {
      window.removeEventListener('blur', closeContextMenu);
      window.removeEventListener('resize', closeContextMenu);
      document.removeEventListener('scroll', closeContextMenu, true);
    };
  }, []);
}

// Opens at the pointer with the first available item focused, so the keyboard works straight away.
function useMenuAtPointer(menuRef: RefObject<HTMLDivElement | null>, pointerX: number, pointerY: number): CSSProperties {
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    if (!menuRef.current) return;
    setPosition(floatingPositionNear({ top: pointerY, bottom: pointerY, left: pointerX }, menuRef.current));
    focusMenuItem(menuRef.current, 'first');
  }, [menuRef, pointerX, pointerY]);
  return position;
}

function CommandGroups({ groups, onHover }: { groups: MenuCommand[][]; onHover: () => void }) {
  return groups.map((group, groupIndex) => (
    <Fragment key={group[0]?.label ?? groupIndex}>
      {groupIndex > 0 && <div role="separator" className="context-menu__separator" />}
      {group.map((command) => (
        <MenuItem key={command.label} label={command.label} shortcut={command.shortcut} isDisabled={command.isDisabled} onChoose={() => chooseAndClose(command.run)} onHover={onHover} />
      ))}
    </Fragment>
  ));
}

function OpenContextMenu({ request }: { request: ContextMenuRequest }) {
  const { target, pointerX, pointerY } = request;
  const layerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [stylesButton, setStylesButton] = useState<HTMLButtonElement | null>(null);
  const [submenuState, setSubmenuState] = useState<SubmenuState>('closed');
  // Read once: the menu holds focus, so neither the history nor the selection changes while it is open.
  const [commandGroups] = useState(() => commandsFor(target));
  const styledEditor = target.kind === 'editor' && target.editor.isEditable ? target.editor : null;
  const position = useMenuAtPointer(menuRef, pointerX, pointerY);
  useOutsidePress(layerRef, closeContextMenu);
  useCloseOnViewportChange();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => handleMenuKey(event, {
    rootMenu: menuRef.current,
    submenuTrigger: stylesButton,
    openSubmenu: () => setSubmenuState('keyboard'),
    closeSubmenu: () => {
      setSubmenuState('closed');
      stylesButton?.focus();
    },
    closeAll: () => {
      closeContextMenu();
      returnFocusTo(target);
    },
  });

  return (
    <div ref={layerRef} onKeyDown={handleKeyDown}>
      <div ref={menuRef} className="context-menu" style={position} role="menu" aria-label="Edit">
        <CommandGroups groups={commandGroups} onHover={() => setSubmenuState('closed')} />
        {styledEditor && (
          <>
            <div role="separator" className="context-menu__separator" />
            <MenuItem
              label="Styles"
              glyph="Aa"
              buttonRef={setStylesButton}
              submenuState={submenuState === 'closed' ? 'closed' : 'open'}
              onChoose={() => setSubmenuState('keyboard')}
              onHover={() => setSubmenuState((currentState) => (currentState === 'closed' ? 'pointer' : currentState))}
            />
          </>
        )}
      </div>
      {styledEditor && submenuState !== 'closed' && stylesButton && (
        <StylesSubmenu editor={styledEditor} anchorElement={stylesButton} shouldFocusFirstItem={submenuState === 'keyboard'} onChoose={chooseAndClose} />
      )}
    </div>
  );
}

export function ContextMenu() {
  const { request, requestId } = useContextMenuState();
  useFieldContextMenu(MENU_SELECTOR);
  if (!request) return null;
  return <OpenContextMenu key={requestId} request={request} />;
}
