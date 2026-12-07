// Positioning for floating menus (slash menu, link picker): places them below an anchor, flips
// above when there is no room, and keeps them inside the window.

import type { CSSProperties } from 'react';

export interface AnchorRect {
  top: number;
  bottom: number;
  left: number;
}

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 6;

// Opens below the anchor, flips above it when there is no room, and never leaves the window.
export function floatingPositionNear(anchorRect: AnchorRect, floatingElement: HTMLElement): CSSProperties {
  const { offsetWidth: floatingWidth, offsetHeight: floatingHeight } = floatingElement;
  const maxLeft = window.innerWidth - floatingWidth - VIEWPORT_MARGIN;
  const left = Math.max(VIEWPORT_MARGIN, Math.min(anchorRect.left, maxLeft));
  const fitsBelow = anchorRect.bottom + ANCHOR_GAP + floatingHeight <= window.innerHeight - VIEWPORT_MARGIN;
  const preferredTop = fitsBelow ? anchorRect.bottom + ANCHOR_GAP : anchorRect.top - ANCHOR_GAP - floatingHeight;
  const maxTop = window.innerHeight - floatingHeight - VIEWPORT_MARGIN;
  return { left, top: Math.max(VIEWPORT_MARGIN, Math.min(preferredTop, maxTop)) };
}
