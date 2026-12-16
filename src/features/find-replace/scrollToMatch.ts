// Scrolls the page so the active match is visible, leaving it alone when it already is. The top
// of the visible area is kept clear, because the find bar floats over it.

import type { Editor } from '@tiptap/core';

const FIND_BAR_CLEARANCE_PX = 96;

function scrollContainerOf(element: HTMLElement): HTMLElement | null {
  for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
    const { overflowY } = getComputedStyle(ancestor);
    if (overflowY === 'auto' || overflowY === 'scroll') return ancestor;
  }
  return null;
}

export function scrollActiveMatchIntoView(editor: Editor): void {
  const activeMatchElement = editor.view.dom.querySelector<HTMLElement>('.find-match--active');
  if (!activeMatchElement) return;
  const scrollContainer = scrollContainerOf(activeMatchElement);
  if (!scrollContainer) return;
  const matchRect = activeMatchElement.getBoundingClientRect();
  const containerRect = scrollContainer.getBoundingClientRect();
  const isVisible = matchRect.top >= containerRect.top + FIND_BAR_CLEARANCE_PX && matchRect.bottom <= containerRect.bottom;
  if (isVisible) return;
  const centeredOffset = matchRect.top - containerRect.top - scrollContainer.clientHeight / 2;
  scrollContainer.scrollTop += centeredOffset;
}
