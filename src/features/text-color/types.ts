// Types for text and background colors: which of the two a choice applies to, the named colors the
// color menu offers, and a request to open that menu.

import type { Editor } from '@tiptap/core';
import type { AnchorRect } from '../../components';

export type ColorTarget = 'text' | 'background';

export interface NamedColor {
  name: string;
  hex: string;
}

export interface ColorMenuRequest {
  editor: Editor;
  anchorRect: AnchorRect;
}
