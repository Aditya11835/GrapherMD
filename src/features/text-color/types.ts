// Types for text and background colors: which of the two a choice applies to, the named colors the
// color menu offers, a request to open that menu (for the selection's marks, or for table cells),
// and the color sections the menu lists.

import type { Editor } from '@tiptap/core';
import type { AnchorRect } from '../../components';

export type ColorTarget = 'text' | 'background';

export interface NamedColor {
  name: string;
  hex: string;
}

// A table cell color picked in the color menu; the tables feature reads and applies it.
export interface CellColorChoice {
  activeColor: string | null;
  apply: (color: string | null) => void;
}

export interface ColorMenuRequest {
  editor: Editor;
  anchorRect: AnchorRect;
  // Set when the menu picks the selected cells' color instead of text colors.
  cellColor?: CellColorChoice;
}

// One section of the menu: its title, which palette it offers, the color in use, and how to apply one.
export interface ColorSection {
  key: string;
  title: string;
  palette: ColorTarget;
  activeColor: string | null;
  apply: (color: string | null) => void;
}
