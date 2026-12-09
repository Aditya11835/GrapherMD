// Calls a handler when the pointer is pressed outside an element, for closing floating menus.

import { useEffect, type RefObject } from 'react';

// Capture phase, so a press on the editor closes the menu before the editor reacts to it.
export function useOutsidePress(elementRef: RefObject<HTMLElement | null>, onOutsidePress: () => void): void {
  useEffect(() => {
    const handlePress = (event: MouseEvent) => {
      if (event.target instanceof Node && !elementRef.current?.contains(event.target)) onOutsidePress();
    };
    document.addEventListener('mousedown', handlePress, true);
    return () => document.removeEventListener('mousedown', handlePress, true);
  }, [elementRef, onOutsidePress]);
}
