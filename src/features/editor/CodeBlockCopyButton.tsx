// A Copy button that floats over the code block under the pointer. It sits outside the editable
// content, so typing, the caret, and the block's own markup never have to account for it.

import type { Editor } from '@tiptap/core';
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';

const COPIED_LABEL_MS = 1500;
const BUTTON_INSET = 8;

interface HoveredCodeBlock {
  preElement: HTMLElement;
  top: number;
  right: number;
}

function hoveredCodeBlockAt(target: EventTarget | null, editorElement: HTMLElement): HoveredCodeBlock | null {
  const preElement = target instanceof Element ? target.closest('pre') : null;
  const container = editorElement.closest<HTMLElement>('.page-editor-body');
  if (!(preElement instanceof HTMLElement) || !container || !editorElement.contains(preElement)) return null;
  const preRect = preElement.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  return { preElement, top: preRect.top - containerRect.top + BUTTON_INSET, right: containerRect.right - preRect.right + BUTTON_INSET };
}

export function CodeBlockCopyButton({ editor }: { editor: Editor }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const resetLabelTimerRef = useRef<number | undefined>(undefined);
  const [hoveredBlock, setHoveredBlock] = useState<HoveredCodeBlock | null>(null);
  const [copyLabel, setCopyLabel] = useState('Copy');

  useEffect(() => {
    const editorElement = editor.view.dom;
    const followPointer = (event: MouseEvent) => setHoveredBlock(hoveredCodeBlockAt(event.target, editorElement));
    const hideUnlessOnButton = (event: MouseEvent) => event.relatedTarget !== buttonRef.current && setHoveredBlock(null);
    editorElement.addEventListener('mouseover', followPointer);
    editorElement.addEventListener('mouseleave', hideUnlessOnButton);
    return () => {
      editorElement.removeEventListener('mouseover', followPointer);
      editorElement.removeEventListener('mouseleave', hideUnlessOnButton);
      window.clearTimeout(resetLabelTimerRef.current);
    };
  }, [editor]);

  const copyCode = async () => {
    if (!hoveredBlock) return;
    try {
      await navigator.clipboard.writeText(hoveredBlock.preElement.textContent ?? '');
      setCopyLabel('Copied');
    } catch {
      setCopyLabel('Copy failed');
    }
    window.clearTimeout(resetLabelTimerRef.current);
    resetLabelTimerRef.current = window.setTimeout(() => setCopyLabel('Copy'), COPIED_LABEL_MS);
  };

  const leaveButton = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const isBackOnBlock = event.relatedTarget instanceof Node && hoveredBlock?.preElement.contains(event.relatedTarget);
    if (!isBackOnBlock) setHoveredBlock(null);
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className="code-copy-button"
      aria-label="Copy code"
      hidden={!hoveredBlock}
      style={hoveredBlock ? { top: hoveredBlock.top, right: hoveredBlock.right } : undefined}
      // Keeps the caret and selection where they are.
      onMouseDown={(event) => event.preventDefault()}
      onMouseLeave={leaveButton}
      onClick={() => void copyCode()}
    >
      {copyLabel}
    </button>
  );
}
