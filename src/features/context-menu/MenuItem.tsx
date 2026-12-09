// One row of the right-click menu or its Styles submenu: a glyph column, the label, and a shortcut hint or submenu arrow.
// Hovering a row focuses it, so the mouse and the keyboard share one highlight.

import type { Ref } from 'react';
import { CheckIcon, ChevronRightIcon } from '../../components';

interface MenuItemProps {
  label: string;
  glyph?: string;
  glyphClassName?: string;
  shortcut?: string;
  isChecked?: boolean;
  isDisabled?: boolean;
  submenuState?: 'open' | 'closed';
  buttonRef?: Ref<HTMLButtonElement>;
  onChoose: () => void;
  onHover?: () => void;
}

function itemRoleOf(isChecked: boolean | undefined): 'menuitem' | 'menuitemcheckbox' {
  return isChecked === undefined ? 'menuitem' : 'menuitemcheckbox';
}

export function MenuItem(props: MenuItemProps) {
  const { label, glyph, glyphClassName, shortcut, isChecked, isDisabled, submenuState, buttonRef, onChoose, onHover } = props;
  const hasSubmenu = submenuState !== undefined;
  return (
    <button
      ref={buttonRef}
      type="button"
      role={itemRoleOf(isChecked)}
      aria-checked={isChecked}
      aria-haspopup={hasSubmenu ? 'menu' : undefined}
      aria-expanded={hasSubmenu ? submenuState === 'open' : undefined}
      className="context-menu__item"
      disabled={isDisabled}
      tabIndex={-1}
      // Keeps the editor selection intact until an action runs.
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={(event) => {
        event.currentTarget.focus();
        onHover?.();
      }}
      onClick={onChoose}
    >
      <span className={['context-menu__glyph', glyphClassName].filter(Boolean).join(' ')} aria-hidden="true">
        {glyph}
      </span>
      <span className="context-menu__label">{label}</span>
      {isChecked && <CheckIcon className="context-menu__check" />}
      {shortcut && <span className="context-menu__shortcut">{shortcut}</span>}
      {hasSubmenu && <ChevronRightIcon className="context-menu__arrow" />}
    </button>
  );
}
