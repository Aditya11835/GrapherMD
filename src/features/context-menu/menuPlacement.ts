// Places the Styles submenu beside its menu row: to the right when it fits, otherwise to the left,
// and always inside the window.

import type { CSSProperties } from 'react';

const VIEWPORT_MARGIN = 8;
const SUBMENU_GAP = 2;
// Lines the submenu's first item up with the row that opened it, past the menu's padding.
const SUBMENU_TOP_OFFSET = 4;

export function submenuPositionBeside(anchorRect: DOMRect, submenuElement: HTMLElement): CSSProperties {
  const { offsetWidth: submenuWidth, offsetHeight: submenuHeight } = submenuElement;
  const fitsRight = anchorRect.right + SUBMENU_GAP + submenuWidth <= window.innerWidth - VIEWPORT_MARGIN;
  const left = fitsRight ? anchorRect.right + SUBMENU_GAP : Math.max(VIEWPORT_MARGIN, anchorRect.left - SUBMENU_GAP - submenuWidth);
  const maxTop = window.innerHeight - submenuHeight - VIEWPORT_MARGIN;
  return { left, top: Math.max(VIEWPORT_MARGIN, Math.min(anchorRect.top - SUBMENU_TOP_OFFSET, maxTop)) };
}
