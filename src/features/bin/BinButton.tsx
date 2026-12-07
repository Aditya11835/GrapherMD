// Sidebar button that opens the Bin dialog.

import { useState } from 'react';
import { TrashIcon } from '../../components';
import { BinDialog } from './BinDialog';
import { useBinItems } from './binStore';

export function BinButton() {
  const [isOpen, setIsOpen] = useState(false);
  const itemCount = useBinItems().length;

  return (
    <>
      <button type="button" className="footer-button" onClick={() => setIsOpen(true)}>
        <TrashIcon />
        <span>Bin</span>
        {itemCount > 0 && <span className="footer-button__count">{itemCount}</span>}
      </button>
      <BinDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
