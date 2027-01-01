// Dragging pages in the sidebar: drop a page on another page to make it a sub-page, or on the empty
// space below the tree to move it to the top of the vault. Hovering a collapsed page while dragging
// opens it, so deeper pages can be reached.

import { useCallback, useRef, useState, type DragEvent } from 'react';
import { notifyError } from '../notifications';
import { canMovePageNode, movePageNode } from '../vault';
import { expandNodes } from './pageTreeStore';
import type { PageNode } from './types';

const PAGE_DRAG_TYPE = 'application/x-graphermd-page';
const EXPAND_ON_HOVER_MS = 700;
export const VAULT_TOP_DROP_ID = '';

interface DropTarget {
  id: string;
  folderRelativePath: string;
  isCollapsedParent: boolean;
}

function dropTargetOf(node: PageNode | null, isExpanded: boolean): DropTarget {
  if (!node) return { id: VAULT_TOP_DROP_ID, folderRelativePath: '', isCollapsedParent: false };
  return { id: node.id, folderRelativePath: node.folderRelativePath, isCollapsedParent: node.children.length > 0 && !isExpanded };
}

export function usePageDrag() {
  const draggedIdRef = useRef<string | null>(null);
  const expandTimerRef = useRef<number | undefined>(undefined);
  const dropTargetIdRef = useRef<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const showDropTarget = useCallback((target: DropTarget | null) => {
    const nextId = target?.id ?? null;
    if (dropTargetIdRef.current === nextId) return;
    dropTargetIdRef.current = nextId;
    window.clearTimeout(expandTimerRef.current);
    if (target?.isCollapsedParent) expandTimerRef.current = window.setTimeout(() => expandNodes([target.id]), EXPAND_ON_HOVER_MS);
    setDropTargetId(nextId);
  }, []);

  const startDrag = useCallback((node: PageNode, event: DragEvent) => {
    draggedIdRef.current = node.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(PAGE_DRAG_TYPE, node.id);
  }, []);

  const endDrag = useCallback(() => {
    draggedIdRef.current = null;
    dropTargetIdRef.current = null;
    window.clearTimeout(expandTimerRef.current);
    setDropTargetId(null);
  }, []);

  // Rows stop the event even when they refuse the drop, so the space below the tree is not offered instead.
  const dragOver = useCallback((node: PageNode | null, isExpanded: boolean, event: DragEvent) => {
    const draggedId = draggedIdRef.current;
    if (draggedId === null) return;
    event.stopPropagation();
    const target = dropTargetOf(node, isExpanded);
    if (!canMovePageNode(draggedId, target.folderRelativePath)) {
      showDropTarget(null);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    showDropTarget(target);
  }, [showDropTarget]);

  const drop = useCallback(async (node: PageNode | null, event: DragEvent) => {
    const draggedId = draggedIdRef.current;
    endDrag();
    if (draggedId === null) return;
    event.preventDefault();
    event.stopPropagation();
    const { id, folderRelativePath } = dropTargetOf(node, true);
    if (!canMovePageNode(draggedId, folderRelativePath)) return;
    try {
      await movePageNode(draggedId, folderRelativePath);
      if (node) expandNodes([id]);
    } catch (error) {
      notifyError(error, 'Could not move the page.');
    }
  }, [endDrag]);

  return { dropTargetId, startDrag, endDrag, dragOver, drop };
}
