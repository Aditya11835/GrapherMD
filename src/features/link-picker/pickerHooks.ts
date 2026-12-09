// Hooks used by the link picker: expanded tree rows and placing the bubble next to the caret.

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { floatingPositionNear, type AnchorRect } from '../../components';

export function useExpandedKeys(initialKeys: string[]) {
  const [expandedKeys, setExpandedKeys] = useState<ReadonlySet<string>>(() => new Set(initialKeys));
  const setExpanded = (expandKey: string, shouldExpand: boolean) =>
    setExpandedKeys((currentKeys) => {
      const nextKeys = new Set(currentKeys);
      if (shouldExpand) nextKeys.add(expandKey);
      else nextKeys.delete(expandKey);
      return nextKeys;
    });
  const toggleExpanded = (expandKey: string) => setExpanded(expandKey, !expandedKeys.has(expandKey));
  return { expandedKeys, setExpanded, toggleExpanded };
}

// Places the picker next to its anchor and keeps the highlighted option scrolled into view. It starts
// transparent rather than hidden, so the input can take focus on mount.
export function usePickerPlacement(pickerRef: RefObject<HTMLElement | null>, anchorRect: AnchorRect, optionCount: number, activeIndex: number) {
  const [position, setPosition] = useState<CSSProperties>({ opacity: 0 });

  useLayoutEffect(() => {
    if (pickerRef.current) setPosition(floatingPositionNear(anchorRect, pickerRef.current));
  }, [pickerRef, anchorRect, optionCount]);

  useLayoutEffect(() => {
    pickerRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [pickerRef, activeIndex, optionCount]);

  return position;
}
