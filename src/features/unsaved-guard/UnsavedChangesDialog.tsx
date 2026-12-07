// The Save / Don't save / Cancel prompt shown before closing tabs or the app with unsaved changes.

import { Button, Dialog, DialogActions } from '../../components';
import { answerUnsavedPrompt, useUnsavedPromptTitles } from './unsavedGuard';

function promptText(pageTitles: string[]): { title: string; description: string } {
  if (pageTitles.length === 1) {
    return { title: `Save changes to "${pageTitles[0] ?? ''}"?`, description: "Your changes will be lost if you don't save them." };
  }
  const quotedTitles = pageTitles.map((pageTitle) => `"${pageTitle}"`).join(', ');
  return { title: `Save changes to ${pageTitles.length} pages?`, description: `${quotedTitles} have changes that will be lost if you don't save them.` };
}

export function UnsavedChangesDialog() {
  const pageTitles = useUnsavedPromptTitles();
  const { title, description } = promptText(pageTitles ?? []);
  return (
    <Dialog isOpen={pageTitles !== null} title={title} description={description} onClose={() => answerUnsavedPrompt('cancel')}>
      <DialogActions>
        <Button variant="quiet" onClick={() => answerUnsavedPrompt('cancel')}>Cancel</Button>
        <Button variant="danger" onClick={() => answerUnsavedPrompt('discard')}>Don't save</Button>
        <Button variant="primary" onClick={() => answerUnsavedPrompt('save')} autoFocus>
          {pageTitles && pageTitles.length > 1 ? 'Save all' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
