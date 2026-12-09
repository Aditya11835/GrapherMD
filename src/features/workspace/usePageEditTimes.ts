// Keeps each vault page's last-edit time current after a save, so sorting by edit time in the
// sidebar does not wait for the next vault rescan.

import { useEffect } from 'react';
import { onFileSaved } from '../editor';
import { markPageEdited } from '../vault';

export function usePageEditTimes(): void {
  useEffect(() => onFileSaved((filePath) => markPageEdited(filePath, Date.now())), []);
}
