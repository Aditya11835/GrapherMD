// The handle on the sidebar's right edge: drag to resize, arrow keys to nudge, double-click to reset.

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { applySidebarWidth, DEFAULT_SIDEBAR_WIDTH, maxSidebarWidth, MIN_SIDEBAR_WIDTH, storedSidebarWidth } from './sidebarWidth';

const KEYBOARD_STEP = 16;

interface DragStart {
  pointerX: number;
  width: number;
}

export function SidebarResizer() {
  const [width, setWidth] = useState(storedSidebarWidth);
  const dragStartRef = useRef<DragStart | null>(null);

  const resizeTo = (nextWidth: number, shouldRemember: boolean) => setWidth(applySidebarWidth(nextWidth, shouldRemember));

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = { pointerX: event.clientX, width };
    document.documentElement.dataset.sidebarResizing = 'true';
  };

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    const dragStart = dragStartRef.current;
    if (dragStart) resizeTo(dragStart.width + event.clientX - dragStart.pointerX, false);
  };

  const endDrag = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    delete document.documentElement.dataset.sidebarResizing;
    resizeTo(width, true);
  };

  const nudge = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (direction === 0) return;
    event.preventDefault();
    resizeTo(width + direction * KEYBOARD_STEP, true);
  };

  return (
    <div
      className="sidebar__resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={MIN_SIDEBAR_WIDTH}
      aria-valuemax={maxSidebarWidth()}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize. Double-click to reset."
      onPointerDown={startDrag}
      onPointerMove={followPointer}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => resizeTo(DEFAULT_SIDEBAR_WIDTH, true)}
      onKeyDown={nudge}
    />
  );
}
