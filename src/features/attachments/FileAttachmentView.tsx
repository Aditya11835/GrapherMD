// A file block on the page: a card with the file's name and size that opens the file in the system's
// default app when clicked, or says the file is missing.

import type { NodeViewProps } from '@tiptap/react';
import { NodeViewWrapper } from '@tiptap/react';
import { platformShell } from '../../adapters';
import { formatFileSize } from '../../core/attachmentFiles';
import { PaperclipIcon } from '../../components';
import { notifyError } from '../notifications';
import { attachmentDisplayName } from './attachmentDisplay';
import type { AttachmentNodeOptions, ResolvedAttachment } from './types';
import { useResolvedAttachment } from './useResolvedAttachment';

function detailFor(resolved: ResolvedAttachment): string {
  if (resolved.status === 'missing') return 'File not found';
  if (resolved.status === 'loading' || resolved.sizeBytes === null) return '';
  return formatFileSize(resolved.sizeBytes);
}

async function openAttachment(filePath: string): Promise<void> {
  try {
    await platformShell.openFileExternally(filePath);
  } catch (error) {
    notifyError(error, 'Could not open the file.');
  }
}

export function FileAttachmentView({ node, selected, extension }: NodeViewProps) {
  const { getSourceFilePath } = extension.options as AttachmentNodeOptions;
  const href = typeof node.attrs.href === 'string' ? node.attrs.href : '';
  const name = typeof node.attrs.name === 'string' && node.attrs.name ? node.attrs.name : attachmentDisplayName(href);
  const resolved = useResolvedAttachment(href, getSourceFilePath);
  const openableFilePath = resolved.status === 'found' ? resolved.filePath : null;
  const classNames = ['file-attachment', selected && 'is-selected', resolved.status === 'missing' && 'is-missing'].filter(Boolean).join(' ');

  return (
    <NodeViewWrapper className={classNames} data-drag-handle="">
      <button
        type="button"
        className="file-attachment__card"
        title={openableFilePath ? `Open ${name}` : undefined}
        disabled={!openableFilePath}
        onClick={() => openableFilePath && void openAttachment(openableFilePath)}
      >
        <PaperclipIcon className="file-attachment__icon" />
        <span className="file-attachment__name">{name}</span>
        <span className="file-attachment__detail">{detailFor(resolved)}</span>
      </button>
    </NodeViewWrapper>
  );
}
