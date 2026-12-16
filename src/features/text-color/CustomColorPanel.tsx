// The color menu's custom view: a full-range color picker with an RGB hex code field, a preview of
// the selection in that color, and Back and Apply.

import { useState } from 'react';
import { Button, ColorPicker } from '../../components';
import { hexToHsv, hsvToHex, normalizeHexColor, readableInkOn } from '../../core/colors';
import { startingCustomColor } from './colorPalette';
import type { ColorTarget } from './types';

interface CustomColorPanelProps {
  target: ColorTarget;
  activeColor: string | null;
  onApply: (color: string) => void;
  onBack: () => void;
}

function previewStyle(target: ColorTarget, hexColor: string) {
  if (target === 'text') return { color: hexColor };
  const ink = readableInkOn(hexColor);
  return { backgroundColor: hexColor, color: ink === 'dark' ? '#1b1d1c' : '#f6f7f5' };
}

export function CustomColorPanel({ target, activeColor, onApply, onBack }: CustomColorPanelProps) {
  const [pickedColor, setPickedColor] = useState(() => hexToHsv(normalizeHexColor(activeColor ?? '') ?? startingCustomColor(target)));
  const pickedHexColor = hsvToHex(pickedColor);
  const apply = () => onApply(pickedHexColor);
  return (
    <div className="color-menu__custom" role="group" aria-label={target === 'text' ? 'Custom text color' : 'Custom background color'}>
      <div className="color-menu__heading">{target === 'text' ? 'Custom text color' : 'Custom background color'}</div>
      <ColorPicker color={pickedColor} onColorChange={setPickedColor} onSubmit={apply} />
      <p className="color-menu__preview">
        <span style={previewStyle(target, pickedHexColor)}>The quick brown fox</span>
      </p>
      <div className="color-menu__actions">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button onClick={apply}>Apply</Button>
      </div>
    </div>
  );
}
