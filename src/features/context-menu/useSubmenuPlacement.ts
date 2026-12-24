// Places a submenu beside the row that opened it and, when it was opened from the keyboard, focuses
// its first item. Shared by the Styles and Table submenus.

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { focusMenuItem } from './menuKeyboard';
import { submenuPositionBeside } from './menuPlacement';

export function useSubmenuPlacement(submenuRef: RefObject<HTMLDivElement | null>, anchorElement: HTMLElement, shouldFocusFirstItem: boolean): CSSProperties {
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    const submenuElement = submenuRef.current;
    if (!submenuElement) return;
    setPosition(submenuPositionBeside(anchorElement.getBoundingClientRect(), submenuElement));
    if (shouldFocusFirstItem) focusMenuItem(submenuElement, 'first');
  }, [submenuRef, anchorElement, shouldFocusFirstItem]);
  return position;
}
