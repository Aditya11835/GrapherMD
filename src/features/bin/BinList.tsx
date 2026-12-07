// Checkbox list of Bin items with a select-all toggle, used inside the Bin dialog.

import { useState } from 'react';
import { FolderIcon, PageIcon } from '../../components';
import type { BinItem } from '../../core/bin';
import { describeBinItem } from './binActions';

interface BinListProps {
  items: BinItem[];
  selectedIds: ReadonlySet<string>;
  onToggleItem: (itemId: string) => void;
  onToggleAll: () => void;
}

export function BinList({ items, selectedIds, onToggleItem, onToggleAll }: BinListProps) {
  // Mounted only while the Bin dialog is open, so this is the time the Bin was opened.
  const [openedAt] = useState(() => new Date());
  const isAllSelected = items.length > 0 && selectedIds.size === items.length;
  const isPartlySelected = selectedIds.size > 0 && !isAllSelected;

  if (items.length === 0) return <p className="bin__empty">The Bin is empty.</p>;

  return (
    <div className="bin">
      <label className="bin__select-all">
        <input
          type="checkbox"
          checked={isAllSelected}
          ref={(input) => {
            if (input) input.indeterminate = isPartlySelected;
          }}
          onChange={onToggleAll}
        />
        Select all
      </label>
      <ul className="bin__list">
        {items.map((binItem) => (
          <li key={binItem.id}>
            <label className="bin__item">
              <input type="checkbox" checked={selectedIds.has(binItem.id)} onChange={() => onToggleItem(binItem.id)} />
              {binItem.kind === 'vault' ? <FolderIcon /> : <PageIcon />}
              <span className="bin__text">
                <span className="bin__title">{binItem.title}</span>
                <span className="bin__meta">{describeBinItem(binItem, openedAt)}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
