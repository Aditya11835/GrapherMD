// Pointer handling for a row or column handle: a press without movement is a click (open the line's
// menu); a press that moves is a drag that reports the gap the line would drop into, then drops it.
// Listens on the window, so the drag survives the controls being redrawn under the pointer.

import type { PointerEvent as ReactPointerEvent } from 'react';
import { lineElementsOf } from './tableDom';
import type { TableAxis } from './tableSelection';

const DRAG_THRESHOLD = 4;

export interface LineDragHandlers {
  // The gap under the pointer (0 is before the first line), or null when the drag ends.
  onSlot: (slot: number | null) => void;
  onDrop: (slot: number) => void;
  onClick: () => void;
}

// The number of lines whose middle is before the pointer, which is the gap the line drops into.
export function lineSlotAt(tableElement: HTMLTableElement, axis: TableAxis, clientX: number, clientY: number): number {
  const pointer = axis === 'row' ? clientY : clientX;
  return lineElementsOf(tableElement, axis).filter((lineElement) => {
    const rect = lineElement.getBoundingClientRect();
    return (axis === 'row' ? rect.top + rect.height / 2 : rect.left + rect.width / 2) < pointer;
  }).length;
}

// The index a line moved from `from` into gap `slot` ends up at.
export function dropIndexFor(from: number, slot: number): number {
  return slot > from ? slot - 1 : slot;
}

export function startLineDrag(event: ReactPointerEvent<HTMLElement>, tableElement: HTMLTableElement, axis: TableAxis, handlers: LineDragHandlers): void {
  if (event.button !== 0) return;
  // Keeps the editor's selection and focus until the click or drop decides what happens.
  event.preventDefault();
  const startX = event.clientX;
  const startY = event.clientY;
  let slot: number | null = null;

  const followPointer = (moveEvent: PointerEvent) => {
    const isPastThreshold = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) >= DRAG_THRESHOLD;
    if (slot === null && !isPastThreshold) return;
    slot = lineSlotAt(tableElement, axis, moveEvent.clientX, moveEvent.clientY);
    handlers.onSlot(slot);
  };
  const stopListening = () => {
    window.removeEventListener('pointermove', followPointer);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', cancel);
  };
  const finish = () => {
    stopListening();
    handlers.onSlot(null);
    if (slot === null) handlers.onClick();
    else handlers.onDrop(slot);
  };
  const cancel = () => {
    stopListening();
    handlers.onSlot(null);
  };
  window.addEventListener('pointermove', followPointer);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', cancel);
}
