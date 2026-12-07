// Generic yes or cancel confirmation dialog built on Dialog, with an optional destructive style.

import { Button } from './Button';
import { Dialog, DialogActions } from './Dialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  isDestructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog isOpen={isOpen} title={title} description={description} onClose={onCancel}>
      <DialogActions>
        <Button variant="quiet" onClick={onCancel} autoFocus={isDestructive}>Cancel</Button>
        <Button variant={isDestructive ? 'danger' : 'primary'} onClick={onConfirm} autoFocus={!isDestructive}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
