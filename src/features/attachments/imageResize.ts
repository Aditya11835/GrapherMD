// Drag-to-resize for image blocks: a handle on either side changes the image's width live, and the
// final width is committed once when the pointer is released.

import type { PointerEvent as ReactPointerEvent } from 'react';

const MIN_IMAGE_WIDTH = 64;

export type ResizeSide = 'left' | 'right';

export function startImageResize(event: ReactPointerEvent<HTMLElement>, frameElement: HTMLElement, side: ResizeSide, commitWidth: (width: number) => void): void {
  if (event.button !== 0) return;
  // Keeps ProseMirror from starting a node drag or moving the selection.
  event.preventDefault();
  event.stopPropagation();
  const handleElement = event.currentTarget;
  const startX = event.clientX;
  const startWidth = frameElement.getBoundingClientRect().width;
  const maxWidth = frameElement.parentElement?.clientWidth ?? startWidth;
  let nextWidth = startWidth;

  const followPointer = (moveEvent: PointerEvent) => {
    const deltaX = (moveEvent.clientX - startX) * (side === 'right' ? 1 : -1);
    nextWidth = Math.min(maxWidth, Math.max(MIN_IMAGE_WIDTH, startWidth + deltaX));
    frameElement.style.width = `${nextWidth}px`;
  };
  const finish = () => {
    handleElement.removeEventListener('pointermove', followPointer);
    handleElement.removeEventListener('pointerup', finish);
    handleElement.removeEventListener('pointercancel', finish);
    if (Math.round(nextWidth) !== Math.round(startWidth)) commitWidth(Math.round(nextWidth));
  };
  handleElement.setPointerCapture(event.pointerId);
  handleElement.addEventListener('pointermove', followPointer);
  handleElement.addEventListener('pointerup', finish);
  handleElement.addEventListener('pointercancel', finish);
}
