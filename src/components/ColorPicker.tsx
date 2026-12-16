// Full-range color picker: a saturation and brightness area, a hue slider, and an RGB hex code
// field, so any color from #000000 to #ffffff can be chosen by pointer, keyboard, or typing.
// Controlled through hue, saturation, and value, so the hue survives at gray and black.

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { hexToHsv, hsvToHex, normalizeHexColor, type HsvColor } from '../core/colors';
import './color-picker.css';

interface ColorPickerProps {
  color: HsvColor;
  onColorChange: (color: HsvColor) => void;
  // Enter in the hex field.
  onSubmit?: () => void;
}

const SIX_DIGIT_HEX = /^#?[0-9a-f]{6}$/i;
const KEY_STEP = 0.01;
const SHIFTED_KEY_STEP = 0.1;

const clampUnit = (amount: number) => Math.max(0, Math.min(1, amount));

function colorAtPointer(event: PointerEvent<HTMLDivElement>, hue: number): HsvColor {
  const areaRect = event.currentTarget.getBoundingClientRect();
  return {
    hue,
    saturation: clampUnit((event.clientX - areaRect.left) / areaRect.width),
    value: clampUnit(1 - (event.clientY - areaRect.top) / areaRect.height),
  };
}

function colorAfterArrowKey(event: KeyboardEvent<HTMLDivElement>, color: HsvColor): HsvColor | null {
  const step = event.shiftKey ? SHIFTED_KEY_STEP : KEY_STEP;
  const { saturation, value } = color;
  if (event.key === 'ArrowLeft') return { ...color, saturation: clampUnit(saturation - step) };
  if (event.key === 'ArrowRight') return { ...color, saturation: clampUnit(saturation + step) };
  if (event.key === 'ArrowDown') return { ...color, value: clampUnit(value - step) };
  if (event.key === 'ArrowUp') return { ...color, value: clampUnit(value + step) };
  return null;
}

function SaturationValueArea({ color, onColorChange }: ColorPickerProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const nextColor = colorAfterArrowKey(event, color);
    if (!nextColor) return;
    event.preventDefault();
    onColorChange(nextColor);
  };
  return (
    <div
      className="color-picker__area"
      style={{ backgroundColor: `hsl(${color.hue} 100% 50%)` }}
      role="slider"
      tabIndex={0}
      aria-label="Saturation and brightness"
      aria-valuetext={`Saturation ${Math.round(color.saturation * 100)}%, brightness ${Math.round(color.value * 100)}%`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onColorChange(colorAtPointer(event, color.hue));
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) onColorChange(colorAtPointer(event, color.hue));
      }}
      onKeyDown={handleKeyDown}
    >
      <span
        className="color-picker__thumb"
        style={{ left: `${color.saturation * 100}%`, top: `${(1 - color.value) * 100}%`, backgroundColor: hsvToHex(color) }}
      />
    </div>
  );
}

// Keeps the typed text while it is incomplete; a complete six-digit code updates the color at once.
function HexCodeField({ color, onColorChange, onSubmit }: ColorPickerProps) {
  const hexColor = hsvToHex(color);
  const [draftText, setDraftText] = useState(hexColor);
  const [shownHexColor, setShownHexColor] = useState(hexColor);
  if (hexColor !== shownHexColor) {
    setShownHexColor(hexColor);
    if (normalizeHexColor(draftText) !== hexColor) setDraftText(hexColor);
  }
  const isDraftValid = normalizeHexColor(draftText) !== null;
  return (
    <label className="color-picker__hex">
      <span className="color-picker__hex-label">Hex</span>
      <input
        className="color-picker__hex-input"
        value={draftText}
        maxLength={7}
        spellCheck={false}
        aria-invalid={!isDraftValid}
        aria-label="RGB hex code"
        onChange={(event) => {
          setDraftText(event.target.value);
          if (SIX_DIGIT_HEX.test(event.target.value.trim())) onColorChange(hexToHsv(normalizeHexColor(event.target.value) ?? hexColor));
        }}
        onBlur={() => {
          const typedHexColor = normalizeHexColor(draftText);
          if (typedHexColor) onColorChange(hexToHsv(typedHexColor));
          else setDraftText(hexColor);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          const typedHexColor = normalizeHexColor(draftText);
          if (typedHexColor) onColorChange(hexToHsv(typedHexColor));
          onSubmit?.();
        }}
      />
    </label>
  );
}

export function ColorPicker(props: ColorPickerProps) {
  const { color, onColorChange } = props;
  return (
    <div className="color-picker">
      <SaturationValueArea color={color} onColorChange={onColorChange} />
      <input
        className="color-picker__hue"
        type="range"
        min={0}
        max={359}
        value={Math.round(color.hue)}
        aria-label="Hue"
        onChange={(event) => onColorChange({ ...color, hue: Number(event.target.value) })}
      />
      <HexCodeField {...props} />
    </div>
  );
}
