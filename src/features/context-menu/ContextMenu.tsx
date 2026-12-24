// The app's right-click menu: Undo, Redo, Cut, Copy, Paste, and Select all, plus submenus in the
// editor: Table (inside a table) and Styles (for the selection, or for what is typed next). A table
// row or column handle opens it with that line's actions instead. Opens at the pointer, works with
// the mouse or the keyboard, and closes on an outside press, scroll, or Escape.

import type { Editor } from '@tiptap/core';
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Dispatch, type KeyboardEvent, type RefObject, type SetStateAction } from 'react';
import { floatingPositionNear, useOutsidePress } from '../../components';
import { isTableActive, tableLineActionGroups, type TableAction } from '../tables';
import { closeContextMenu, useContextMenuState } from './contextMenuStore';
import { editorMenuCommands } from './editorCommands';
import { fieldMenuCommands } from './fieldCommands';
import { focusMenuItem, handleMenuKey } from './menuKeyboard';
import { MenuItem } from './MenuItem';
import { StylesSubmenu } from './StylesSubmenu';
import { TableSubmenu } from './TableSubmenu';
import type { ContextMenuRequest, ContextMenuTarget, MenuCommand } from './types';
import { useFieldContextMenu } from './useFieldContextMenu';
import './context-menu.css';

const MENU_SELECTOR = '.context-menu';

type SubmenuName = 'table' | 'styles';

// "keyboard" opens move focus into the submenu; "pointer" opens leave it on the hovered row.
interface OpenSubmenu {
  name: SubmenuName;
  openedBy: 'pointer' | 'keyboard';
}

interface SubmenuEntry {
  name: SubmenuName;
  label: string;
  glyph: string;
}

const TABLE_ENTRY: SubmenuEntry = { name: 'table', label: 'Table', glyph: '⊞' };
const STYLES_ENTRY: SubmenuEntry = { name: 'styles', label: 'Styles', glyph: 'Aa' };

function menuCommandOf({ label, shortcut, isDisabled, isChecked, run }: TableAction): MenuCommand {
  return { label, shortcut: shortcut ?? '', isDisabled, isChecked, run };
}

function commandsFor(target: ContextMenuTarget): MenuCommand[][] {
  if (target.kind === 'editor') return editorMenuCommands(target.editor);
  if (target.kind === 'table-line') return tableLineActionGroups(target.editor, target.axis).map((group) => group.map(menuCommandOf));
  return fieldMenuCommands(target);
}

function menuLabelOf(target: ContextMenuTarget): string {
  if (target.kind !== 'table-line') return 'Edit';
  return target.axis === 'row' ? 'Row' : 'Column';
}

function submenusFor(editor: Editor | null): SubmenuEntry[] {
  if (!editor) return [];
  return isTableActive(editor) ? [TABLE_ENTRY, STYLES_ENTRY] : [STYLES_ENTRY];
}

function returnFocusTo(target: ContextMenuTarget): void {
  if (target.kind === 'editor' || target.kind === 'table-line') target.editor.commands.focus();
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
        <MenuItem key={command.label} label={command.label} shortcut={command.shortcut} isChecked={command.isChecked} isDisabled={command.isDisabled} onChoose={() => chooseAndClose(command.run)} onHover={onHover} />
      ))}
    </Fragment>
  ));
}

interface SubmenuProps {
  name: SubmenuName;
  editor: Editor;
  anchorElement: HTMLElement;
  shouldFocusFirstItem: boolean;
}

function Submenu({ name, ...props }: SubmenuProps) {
  if (name === 'table') return <TableSubmenu {...props} onChoose={chooseAndClose} />;
  return <StylesSubmenu {...props} onChoose={chooseAndClose} />;
}

interface SubmenuRowsProps {
  submenus: SubmenuEntry[];
  openSubmenu: OpenSubmenu | null;
  registerTrigger: (name: SubmenuName) => (element: HTMLButtonElement | null) => void;
  setOpenSubmenu: Dispatch<SetStateAction<OpenSubmenu | null>>;
}

function SubmenuRows({ submenus, openSubmenu, registerTrigger, setOpenSubmenu }: SubmenuRowsProps) {
  if (submenus.length === 0) return null;
  return (
    <>
      <div role="separator" className="context-menu__separator" />
      {submenus.map((entry) => (
        <MenuItem
          key={entry.name}
          label={entry.label}
          glyph={entry.glyph}
          buttonRef={registerTrigger(entry.name)}
          submenuState={openSubmenu?.name === entry.name ? 'open' : 'closed'}
          onChoose={() => setOpenSubmenu({ name: entry.name, openedBy: 'keyboard' })}
          onHover={() => setOpenSubmenu((current) => (current?.name === entry.name ? current : { name: entry.name, openedBy: 'pointer' }))}
        />
      ))}
    </>
  );
}

function OpenContextMenu({ request }: { request: ContextMenuRequest }) {
  const { target, pointerX, pointerY } = request;
  const layerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [triggerElements, setTriggerElements] = useState<Partial<Record<SubmenuName, HTMLButtonElement>>>({});
  const [openSubmenu, setOpenSubmenu] = useState<OpenSubmenu | null>(null);
  // Read once: the menu holds focus, so neither the history nor the selection changes while it is open.
  const [commandGroups] = useState(() => commandsFor(target));
  const editor = target.kind === 'editor' && target.editor.isEditable ? target.editor : null;
  const [submenus] = useState(() => submenusFor(editor));
  const position = useMenuAtPointer(menuRef, pointerX, pointerY);
  useOutsidePress(layerRef, closeContextMenu);
  useCloseOnViewportChange();

  const registerTrigger = (name: SubmenuName) => (element: HTMLButtonElement | null) => {
    if (element && triggerElements[name] !== element) setTriggerElements((current) => ({ ...current, [name]: element }));
  };
  const submenuNameOf = (trigger: HTMLElement) => submenus.find((entry) => triggerElements[entry.name] === trigger)?.name;
  const openAnchor = openSubmenu ? triggerElements[openSubmenu.name] : undefined;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => handleMenuKey(event, {
    rootMenu: menuRef.current,
    submenuTriggers: Object.values(triggerElements),
    openSubmenu: (trigger) => {
      const name = submenuNameOf(trigger);
      if (name) setOpenSubmenu({ name, openedBy: 'keyboard' });
    },
    closeSubmenu: () => {
      setOpenSubmenu(null);
      openAnchor?.focus();
    },
    closeAll: () => {
      closeContextMenu();
      returnFocusTo(target);
    },
  });

  return (
    <div ref={layerRef} onKeyDown={handleKeyDown}>
      <div ref={menuRef} className="context-menu" style={position} role="menu" aria-label={menuLabelOf(target)}>
        <CommandGroups groups={commandGroups} onHover={() => setOpenSubmenu(null)} />
        <SubmenuRows submenus={submenus} openSubmenu={openSubmenu} registerTrigger={registerTrigger} setOpenSubmenu={setOpenSubmenu} />
      </div>
      {editor && openSubmenu && openAnchor && (
        <Submenu key={openSubmenu.name} name={openSubmenu.name} editor={editor} anchorElement={openAnchor} shouldFocusFirstItem={openSubmenu.openedBy === 'keyboard'} />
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
