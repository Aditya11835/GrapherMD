import { useEffect, useState, type RefObject } from 'react';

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

// Capture phase, so a press on the editor closes the picker before the editor reacts to it.
export function useOutsidePress(elementRef: RefObject<HTMLElement | null>, onOutsidePress: () => void): void {
  useEffect(() => {
    const handlePress = (event: MouseEvent) => {
      if (event.target instanceof Node && !elementRef.current?.contains(event.target)) onOutsidePress();
    };
    document.addEventListener('mousedown', handlePress, true);
    return () => document.removeEventListener('mousedown', handlePress, true);
  }, [elementRef, onOutsidePress]);
}
