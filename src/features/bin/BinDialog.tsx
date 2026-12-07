// The Bin window: lists deleted vaults and pages with selection, and restores or permanently
// deletes the selected items (with confirmation).

import { useMemo, useState } from 'react';
import { Button, ConfirmDialog, Dialog, DialogActions } from '../../components';
import { BIN_RETENTION_DAYS } from '../../core/bin';
import { notifyError } from '../notifications';
import { sortBinItemsNewestFirst } from './binActions';
import { BinList } from './BinList';
import { useBinItems } from './binStore';
import { deleteBinItemsPermanently } from './deleteFromBin';
import { restoreBinItems } from './restoreFromBin';
import './bin.css';

interface BinDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BinDialog({ isOpen, onClose }: BinDialogProps) {
  const binItems = useBinItems();
  const items = useMemo(() => sortBinItemsNewestFirst(binItems), [binItems]);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isWorking, setIsWorking] = useState(false);

  const visibleSelection = new Set(items.filter((binItem) => selectedIds.has(binItem.id)).map((binItem) => binItem.id));
  const isAllSelected = items.length > 0 && visibleSelection.size === items.length;
  const hasSelection = visibleSelection.size > 0;

  const toggleItem = (itemId: string) => {
    const nextSelection = new Set(visibleSelection);
    if (!nextSelection.delete(itemId)) nextSelection.add(itemId);
    setSelectedIds(nextSelection);
  };
  const toggleAll = () => setSelectedIds(isAllSelected ? new Set() : new Set(items.map((binItem) => binItem.id)));

  const runOnSelection = async (action: (itemIds: ReadonlySet<string>) => Promise<void>, failureMessage: string) => {
    setIsWorking(true);
    try {
      await action(visibleSelection);
      setSelectedIds(new Set());
    } catch (error) {
      notifyError(error, failureMessage);
    } finally {
      setIsWorking(false);
    }
  };

  const confirmPermanentDelete = async () => {
    setIsConfirmingDelete(false);
    await runOnSelection(deleteBinItemsPermanently, 'Could not delete the selected items.');
  };

  return (
    <Dialog
      isOpen={isOpen}
      title="Bin"
      description={`Deleted pages and vaults stay here for ${BIN_RETENTION_DAYS} days, then they are deleted from your disk.`}
      onClose={onClose}
    >
      <BinList items={items} selectedIds={visibleSelection} onToggleItem={toggleItem} onToggleAll={toggleAll} />
      <DialogActions>
        <Button variant="quiet" onClick={onClose}>Close</Button>
        <Button disabled={!hasSelection || isWorking} onClick={() => setIsConfirmingDelete(true)}>
          Delete permanently
        </Button>
        <Button
          variant="primary"
          disabled={!hasSelection || isWorking}
          onClick={() => runOnSelection(restoreBinItems, 'Could not restore the selected items.')}
        >
          Restore
        </Button>
      </DialogActions>
      <ConfirmDialog
        isOpen={isConfirmingDelete}
        title={`Delete ${visibleSelection.size === 1 ? 'this item' : `${visibleSelection.size} items`} permanently?`}
        description="The files are deleted from your disk right away. They do not go to the system trash and cannot be recovered."
        confirmLabel="Delete permanently"
        isDestructive
        onConfirm={confirmPermanentDelete}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </Dialog>
  );
}
