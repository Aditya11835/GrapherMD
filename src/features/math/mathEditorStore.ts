// State of the math editor bubble: what it edits, where it opens, and what saving or cancelling does.

import { useSyncExternalStore } from 'react';
import type { AnchorRect } from '../../components';
import { createStore } from '../../core/createStore';

export interface MathEditRequest {
  anchorRect: AnchorRect;
  initialLatex: string;
  isDisplayMode: boolean;
  save: (latex: string) => void;
  cancel: () => void;
}

interface MathEditorState {
  request: MathEditRequest | null;
  requestId: number;
}

const mathEditorStore = createStore<MathEditorState>({ request: null, requestId: 0 });

export function openMathEditor(request: MathEditRequest): void {
  mathEditorStore.setState((state) => ({ request, requestId: state.requestId + 1 }));
}

function finishWith(finish: (request: MathEditRequest) => void): void {
  const { request } = mathEditorStore.getState();
  if (!request) return;
  mathEditorStore.setState({ request: null });
  finish(request);
}

export function saveMathEdit(latex: string): void {
  finishWith((request) => request.save(latex));
}

export function cancelMathEdit(): void {
  finishWith((request) => request.cancel());
}

export function useMathEditorState(): MathEditorState {
  return useSyncExternalStore(mathEditorStore.subscribe, mathEditorStore.getState);
}
