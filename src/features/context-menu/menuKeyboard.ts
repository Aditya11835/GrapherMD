// Keyboard movement inside the right-click menu and its submenus: arrows, Home and End move between
// items (wrapping), and the handler for opening, leaving, and closing menus from the keyboard.

import type { KeyboardEvent } from 'react';

type FocusTarget = 'next' | 'previous' | 'first' | 'last';

const FOCUS_TARGET_BY_KEY: Partial<Record<string, FocusTarget>> = {
  ArrowDown: 'next',
  ArrowUp: 'previous',
  Home: 'first',
  End: 'last',
};

export function focusMenuItem(menuElement: HTMLElement, target: FocusTarget): void {
  const items = [...menuElement.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)')];
  const lastIndex = items.length - 1;
  if (lastIndex < 0) return;
  const currentIndex = items.findIndex((item) => item === document.activeElement);
  const indexByTarget: Record<FocusTarget, number> = {
    first: 0,
    last: lastIndex,
    next: currentIndex >= lastIndex ? 0 : currentIndex + 1,
    previous: currentIndex <= 0 ? lastIndex : currentIndex - 1,
  };
  items[indexByTarget[target]]?.focus();
}

interface MenuKeyContext {
  rootMenu: HTMLElement | null;
  submenuTriggers: HTMLElement[];
  openSubmenu: (trigger: HTMLElement) => void;
  closeSubmenu: () => void;
  closeAll: () => void;
}

export function handleMenuKey(event: KeyboardEvent<HTMLElement>, context: MenuKeyContext): void {
  const currentMenu = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[role="menu"]') : null;
  if (!currentMenu) return;
  const isInSubmenu = currentMenu !== context.rootMenu;
  const focusTarget = FOCUS_TARGET_BY_KEY[event.key];
  const focusedTrigger = context.submenuTriggers.find((trigger) => trigger === event.target);
  const keyActions: Partial<Record<string, () => void>> = {
    Escape: isInSubmenu ? context.closeSubmenu : context.closeAll,
    ArrowLeft: isInSubmenu ? context.closeSubmenu : undefined,
    ArrowRight: focusedTrigger ? () => context.openSubmenu(focusedTrigger) : undefined,
    // Focus stays inside the menu until it closes.
    Tab: () => undefined,
  };
  const keyAction = focusTarget ? () => focusMenuItem(currentMenu, focusTarget) : keyActions[event.key];
  if (!keyAction) return;
  event.preventDefault();
  keyAction();
}
