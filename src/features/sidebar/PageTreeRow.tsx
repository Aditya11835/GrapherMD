// One row of the page tree: expand toggle, title (with a file-name hint for same-titled siblings),
// inline rename, hover actions that stay pinned to the right, and dragging to move the page.

import { memo, type CSSProperties, type KeyboardEvent } from 'react';
import { ChevronRightIcon, FolderIcon, IconButton, PageIcon, PencilIcon, PlusIcon, TrashIcon } from '../../components';
import { getBaseName } from '../../core/paths';
import { RenameInput } from './RenameInput';
import type { PageNode, PageTreeHandlers } from './types';

interface PageTreeRowProps extends PageTreeHandlers {
  node: PageNode;
  depth: number;
  isExpanded: boolean;
  isActive: boolean;
  isRenaming: boolean;
  isDropTarget: boolean;
}

export const PageTreeRow = memo(function PageTreeRow(props: PageTreeRowProps) {
  const { node, depth, isExpanded, isActive, isRenaming, isDropTarget, ...handlers } = props;
  const hasChildren = node.children.length > 0;
  const indentStyle = { '--tree-depth': depth } as CSSProperties;
  // Same-titled siblings are told apart by their file names, which are always unique.
  const fileLabel = node.page ? getBaseName(node.page.relativePath) : `${getBaseName(node.folderRelativePath)}/`;

  if (isRenaming) {
    return (
      <li className="page-row page-row--renaming" style={indentStyle}>
        <RenameInput
          currentTitle={node.title}
          onCommit={(newTitle) => handlers.onCommitRename(node, newTitle)}
          onCancel={handlers.onCancelRename}
        />
      </li>
    );
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'F2' && node.page) handlers.onStartRename(node);
    if (event.key === 'Delete') handlers.onDelete(node);
    if (event.key === 'ArrowRight' && hasChildren && !isExpanded) handlers.onToggle(node);
    if (event.key === 'ArrowLeft' && isExpanded) handlers.onToggle(node);
  };

  return (
    <li
      className="page-row"
      data-active={isActive || undefined}
      data-drop-target={isDropTarget || undefined}
      style={indentStyle}
      draggable
      onDragStart={(event) => handlers.onDragStart(node, event)}
      onDragOver={(event) => handlers.onDragOver(node, isExpanded, event)}
      onDrop={(event) => handlers.onDrop(node, event)}
      onDragEnd={handlers.onDragEnd}
    >
      {hasChildren ? (
        <button
          type="button"
          className="page-row__toggle"
          aria-expanded={isExpanded}
          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.title}`}
          onClick={() => handlers.onToggle(node)}
        >
          <ChevronRightIcon />
        </button>
      ) : (
        <span className="page-row__toggle" aria-hidden="true" />
      )}
      <button
        type="button"
        className="page-row__open"
        aria-current={isActive ? 'page' : undefined}
        title={node.page?.relativePath ?? `${node.folderRelativePath}/`}
        onClick={() => (node.page ? handlers.onOpen(node) : handlers.onToggle(node))}
        onDoubleClick={() => node.page && handlers.onStartRename(node)}
        onKeyDown={handleKeyDown}
      >
        {node.page ? <PageIcon className="page-row__icon" /> : <FolderIcon className="page-row__icon" />}
        <span className="page-row__title">{node.title}</span>
        {node.hasSiblingWithSameTitle && <span className="page-row__hint">{fileLabel}</span>}
      </button>
      <div className="page-row__actions">
        <IconButton label={`Add a sub-page to ${node.title}`} onClick={() => handlers.onAddSubPage(node)}>
          <PlusIcon />
        </IconButton>
        {node.page && (
          <IconButton label={`Rename ${node.title}`} onClick={() => handlers.onStartRename(node)}>
            <PencilIcon />
          </IconButton>
        )}
        <IconButton label={`Move ${node.title} to the Bin`} onClick={() => handlers.onDelete(node)}>
          <TrashIcon />
        </IconButton>
      </div>
    </li>
  );
});
