// The color menu's list view: one section per color it sets (Text color and Background color, or
// Cell color for table cells), each with Default, the common colors, and Custom color. The current
// color is checked; choosing it again turns it off.

import { CheckIcon, ChevronRightIcon } from '../../components';
import { paletteFor } from './colorPalette';
import type { ColorSection, ColorTarget } from './types';

interface ColorRowsProps {
  sections: ColorSection[];
  onChoose: (section: ColorSection, color: string | null) => void;
  onCustom: (section: ColorSection) => void;
}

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

function SectionRows({ section, onChoose, onCustom }: { section: ColorSection } & Omit<ColorRowsProps, 'sections'>) {
  const { title, palette: target, activeColor } = section;
  const palette = paletteFor(target);
  const isCustomActive = activeColor !== null && !palette.some((namedColor) => namedColor.hex === activeColor);
  return (
    <div role="group" aria-label={title}>
      <div className="color-menu__heading">{title}</div>
      <ColorRow target={target} label="Default" color={null} isChecked={activeColor === null} onChoose={() => onChoose(section, null)} />
      {palette.map((namedColor) => (
        <ColorRow
          key={namedColor.name}
          target={target}
          label={namedColor.name}
          color={namedColor.hex}
          isChecked={namedColor.hex === activeColor}
          onChoose={() => onChoose(section, namedColor.hex === activeColor ? null : namedColor.hex)}
        />
      ))}
      <button type="button" role="menuitemradio" aria-checked={isCustomActive} className="color-menu__item" tabIndex={-1} onClick={() => onCustom(section)}>
        <ColorGlyph target={target} color={isCustomActive ? activeColor : null} />
        <span className="color-menu__label">{isCustomActive ? `Custom ${activeColor}` : 'Custom color'}</span>
        <ChevronRightIcon className="color-menu__arrow" />
      </button>
    </div>
  );
}

export function ColorRows({ sections, onChoose, onCustom }: ColorRowsProps) {
  return sections.map((section, sectionIndex) => (
    <div key={section.key}>
      {sectionIndex > 0 && <div role="separator" className="color-menu__separator" />}
      <SectionRows section={section} onChoose={onChoose} onCustom={onCustom} />
    </div>
  ));
}
