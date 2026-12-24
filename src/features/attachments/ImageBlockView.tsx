// An image block on the page: the picture at its saved width, with a resize handle on each side while
// hovered or selected, a quiet placeholder while it loads, and a notice when the file is missing.

import type { NodeViewProps } from '@tiptap/react';
import { NodeViewWrapper } from '@tiptap/react';
import { useRef, useState } from 'react';
import { attachmentDisplayName } from './attachmentDisplay';
import { startImageResize, type ResizeSide } from './imageResize';
import type { AttachmentNodeOptions } from './types';
import { useResolvedAttachment } from './useResolvedAttachment';

const RESIZE_SIDES: ResizeSide[] = ['left', 'right'];

export function ImageBlockView({ node, selected, editor, updateAttributes, extension }: NodeViewProps) {
  const { getSourceFilePath } = extension.options as AttachmentNodeOptions;
  const src = typeof node.attrs.src === 'string' ? node.attrs.src : '';
  const alt = typeof node.attrs.alt === 'string' ? node.attrs.alt : '';
  const width = typeof node.attrs.width === 'number' ? node.attrs.width : null;
  const resolved = useResolvedAttachment(src, getSourceFilePath);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const isBroken = resolved.status === 'missing' || (resolved.status === 'found' && failedUrl === resolved.url);

  return (
    <NodeViewWrapper className={selected ? 'image-block is-selected' : 'image-block'} data-drag-handle="">
      {isBroken ? (
        <div className="attachment-missing">Image not found: {attachmentDisplayName(src)}</div>
      ) : (
        <div ref={frameRef} className={width ? 'image-block__frame has-width' : 'image-block__frame'} style={width ? { width } : undefined}>
          {resolved.status === 'found' ? (
            <img className="image-block__image" src={resolved.url} alt={alt} draggable={false} onError={() => setFailedUrl(resolved.url)} />
          ) : (
            <div className="image-block__loading" />
          )}
          {editor.isEditable &&
            RESIZE_SIDES.map((side) => (
              <span
                key={side}
                className={`image-block__handle image-block__handle--${side}`}
                aria-hidden="true"
                onPointerDown={(event) => frameRef.current && startImageResize(event, frameRef.current, side, (nextWidth) => updateAttributes({ width: nextWidth }))}
              />
            ))}
        </div>
      )}
    </NodeViewWrapper>
  );
}
