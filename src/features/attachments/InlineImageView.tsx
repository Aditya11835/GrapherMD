// An image inside a line of text, a list item, or a table cell: shown at its saved width, or as a short
// notice when the file is missing.

import type { NodeViewProps } from '@tiptap/react';
import { NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { attachmentDisplayName } from './attachmentDisplay';
import type { AttachmentNodeOptions } from './types';
import { useResolvedAttachment } from './useResolvedAttachment';

export function InlineImageView({ node, selected, extension }: NodeViewProps) {
  const { getSourceFilePath } = extension.options as AttachmentNodeOptions;
  const src = typeof node.attrs.src === 'string' ? node.attrs.src : '';
  const alt = typeof node.attrs.alt === 'string' ? node.attrs.alt : '';
  const width = typeof node.attrs.width === 'number' ? node.attrs.width : undefined;
  const resolved = useResolvedAttachment(src, getSourceFilePath);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const isBroken = resolved.status === 'missing' || (resolved.status === 'found' && failedUrl === resolved.url);

  return (
    <NodeViewWrapper as="span" className={selected ? 'inline-image is-selected' : 'inline-image'}>
      {isBroken && <span className="attachment-missing attachment-missing--inline">Image not found: {attachmentDisplayName(src)}</span>}
      {!isBroken && resolved.status === 'found' && (
        <img src={resolved.url} alt={alt} width={width} draggable={false} onError={() => setFailedUrl(resolved.url)} />
      )}
    </NodeViewWrapper>
  );
}
