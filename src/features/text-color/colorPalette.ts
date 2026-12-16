// The common colors the color menu lists for text and for backgrounds. Text colors are mid-tones
// that read on both themes; background colors are soft tints whose text ink is picked for contrast.

import type { ColorTarget, NamedColor } from './types';

const TEXT_COLORS: NamedColor[] = [
  { name: 'Gray', hex: '#8a8a85' },
  { name: 'Brown', hex: '#a2725a' },
  { name: 'Orange', hex: '#d9730d' },
  { name: 'Yellow', hex: '#c29a1f' },
  { name: 'Green', hex: '#3f8f5f' },
  { name: 'Blue', hex: '#3a85c0' },
  { name: 'Purple', hex: '#9065b0' },
  { name: 'Pink', hex: '#c14c8a' },
  { name: 'Red', hex: '#d44c47' },
];

const BACKGROUND_COLORS: NamedColor[] = [
  { name: 'Gray', hex: '#e3e2e0' },
  { name: 'Brown', hex: '#eee0da' },
  { name: 'Orange', hex: '#fadec9' },
  { name: 'Yellow', hex: '#fdecc8' },
  { name: 'Green', hex: '#dbeddb' },
  { name: 'Blue', hex: '#d3e5ef' },
  { name: 'Purple', hex: '#e8deee' },
  { name: 'Pink', hex: '#f5e0e9' },
  { name: 'Red', hex: '#ffe2dd' },
];

export function paletteFor(target: ColorTarget): NamedColor[] {
  return target === 'text' ? TEXT_COLORS : BACKGROUND_COLORS;
}

// The color the custom picker starts from when the selection has none.
export function startingCustomColor(target: ColorTarget): string {
  return target === 'text' ? '#3a85c0' : '#fdecc8';
}
