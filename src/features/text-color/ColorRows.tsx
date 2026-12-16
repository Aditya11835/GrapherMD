// The color menu's list view: a Text color and a Background color section, each with Default, the
// common colors, and Custom color. The current color is checked; choosing it again turns it off.

import { CheckIcon, ChevronRightIcon } from '../../components';
import { paletteFor } from './colorPalette';
import type { ColorTarget } from './types';

interface ColorRowsProps {
  activeColors: Record<ColorTarget, string | null>;
  onChoose: (target: ColorTarget, color: string | null) => void;
  onCustom: (target: ColorTarget) => void;
}

const SECTION_TITLES: Record<ColorTarget, string> = { text: 'Text color', background: 'Background color' };

function ColorGlyph({ target, color }: { target: ColorTarget; color: string | null }) {
  const style = target === 'text' ? { color: color ?? undefined } : { backgroundColor: color ?? undefined };
  return (
    <span className={`color-menu__glyph color-menu__glyph--${target}`} style={style} aria-hidden="true">
      A
    </span>
  );
}

interface ColorRowProps {
  target: ColorTarget;
  label: string;
  color: string | null;
  isChecked: boolean;
  onChoose: () => void;
}

function ColorRow({ target, label, color, isChecked, onChoose }: ColorRowProps) {
  return (
    <button type="button" role="menuitemradio" aria-checked={isChecked} className="color-menu__item" tabIndex={-1} onClick={onChoose}>
      <ColorGlyph target={target} color={color} />
      <span className="color-menu__label">{label}</span>
      {isChecked && <CheckIcon className="color-menu__check" />}
    </button>
  );
}

function ColorSection({ target, activeColor, onChoose, onCustom }: { target: ColorTarget; activeColor: string | null } & Omit<ColorRowsProps, 'activeColors'>) {
  const palette = paletteFor(target);
  const isCustomActive = activeColor !== null && !palette.some((namedColor) => namedColor.hex === activeColor);
  return (
    <div role="group" aria-label={SECTION_TITLES[target]}>
      <div className="color-menu__heading">{SECTION_TITLES[target]}</div>
      <ColorRow target={target} label="Default" color={null} isChecked={activeColor === null} onChoose={() => onChoose(target, null)} />
      {palette.map((namedColor) => (
        <ColorRow
          key={namedColor.name}
          target={target}
          label={namedColor.name}
          color={namedColor.hex}
          isChecked={namedColor.hex === activeColor}
          onChoose={() => onChoose(target, namedColor.hex === activeColor ? null : namedColor.hex)}
        />
      ))}
      <button type="button" role="menuitemradio" aria-checked={isCustomActive} className="color-menu__item" tabIndex={-1} onClick={() => onCustom(target)}>
        <ColorGlyph target={target} color={isCustomActive ? activeColor : null} />
        <span className="color-menu__label">{isCustomActive ? `Custom ${activeColor}` : 'Custom color'}</span>
        <ChevronRightIcon className="color-menu__arrow" />
      </button>
    </div>
  );
}

export function ColorRows({ activeColors, onChoose, onCustom }: ColorRowsProps) {
  return (
    <>
      <ColorSection target="text" activeColor={activeColors.text} onChoose={onChoose} onCustom={onCustom} />
      <div role="separator" className="color-menu__separator" />
      <ColorSection target="background" activeColor={activeColors.background} onChoose={onChoose} onCustom={onCustom} />
    </>
  );
}
