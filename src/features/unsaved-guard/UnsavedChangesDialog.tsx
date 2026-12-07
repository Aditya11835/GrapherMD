import { Button, Dialog, DialogActions } from '../../components';
import { answerUnsavedPrompt, useIsUnsavedPromptOpen } from './unsavedGuard';

interface UnsavedChangesDialogProps {
  documentTitle: string;
}

export function UnsavedChangesDialog({ documentTitle }: UnsavedChangesDialogProps) {
  const isOpen = useIsUnsavedPromptOpen();
  return (
    <Dialog
      isOpen={isOpen}
      title={`Save changes to "${documentTitle}"?`}
      description="Your changes will be lost if you don't save them."
      onClose={() => answerUnsavedPrompt('cancel')}
    >
      <DialogActions>
        <Button variant="quiet" onClick={() => answerUnsavedPrompt('cancel')}>Cancel</Button>
        <Button variant="danger" onClick={() => answerUnsavedPrompt('discard')}>Don't save</Button>
        <Button variant="primary" onClick={() => answerUnsavedPrompt('save')} autoFocus>Save</Button>
      </DialogActions>
    </Dialog>
  );
}
