// Keyboard handling for the link picker: arrow navigation, Enter, Escape, and expand or collapse
// while browsing.

import { expandKeyOf, type PickerOption } from './pickerOptions';

interface PickerKeyContext {
  options: PickerOption[];
  activeIndex: number;
  isBrowsing: boolean;
  highlight: (index: number) => void;
  choose: (option: PickerOption) => void;
  setExpanded: (expandKey: string, shouldExpand: boolean) => void;
  dismiss: () => void;
}

// Arrow keys move through options (wrapping), Enter chooses, Escape closes; while browsing the tree,
// Right and Left expand and collapse the highlighted vault or page.
export function pickerKeyActions(context: PickerKeyContext): Record<string, () => void> {
  const { options, activeIndex, isBrowsing, highlight, choose, setExpanded, dismiss } = context;
  const optionCount = Math.max(options.length, 1);
  const activeOption = options[activeIndex];
  const keyActions: Record<string, () => void> = {
    ArrowDown: () => highlight((activeIndex + 1) % optionCount),
    ArrowUp: () => highlight((activeIndex - 1 + optionCount) % optionCount),
    Enter: () => activeOption && choose(activeOption),
    Escape: dismiss,
  };
  const activeExpandKey = activeOption ? expandKeyOf(activeOption) : null;
  if (activeExpandKey && isBrowsing) {
    keyActions.ArrowRight = () => setExpanded(activeExpandKey, true);
    keyActions.ArrowLeft = () => setExpanded(activeExpandKey, false);
  }
  return keyActions;
}
