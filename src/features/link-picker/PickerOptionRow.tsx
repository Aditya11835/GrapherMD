// One row of the link picker list (web link, vault, page, folder, create page, or remove link).

import type { ReactNode } from 'react';
import { ChevronRightIcon, ExternalLinkIcon, FolderIcon, PageIcon, PlusIcon, UnlinkIcon } from '../../components';
import { expandKeyOf, type PickerOption } from './pickerOptions';

interface PickerOptionRowProps {
  option: PickerOption;
  isHighlighted: boolean;
  onChoose: (option: PickerOption) => void;
  onToggle: (expandKey: string) => void;
  onHover: () => void;
}

interface RowContent {
  icon: ReactNode;
  title: string;
  detail: string;
  depth: number;
}

function contentOf(option: PickerOption): RowContent {
  switch (option.kind) {
    case 'web':
      return { icon: <ExternalLinkIcon />, title: option.href, detail: 'Web link, opens in your browser', depth: 0 };
    case 'vault':
      return { icon: <FolderIcon />, title: option.vault.name, detail: '', depth: 0 };
    case 'page':
      return { icon: <PageIcon />, title: option.page.title, detail: option.context, depth: option.depth };
    case 'folder':
      return { icon: <FolderIcon />, title: option.title, detail: '', depth: option.depth };
    case 'create':
      return { icon: <PlusIcon />, title: `Create page "${option.title}"`, detail: `New page in ${option.vaultName}`, depth: 0 };
    case 'remove':
      return { icon: <UnlinkIcon />, title: 'Remove link', detail: '', depth: 0 };
  }
}

export function PickerOptionRow({ option, isHighlighted, onChoose, onToggle, onHover }: PickerOptionRowProps) {
  const { icon, title, detail, depth } = contentOf(option);
  const expandKey = expandKeyOf(option);
  const isExpanded = 'isExpanded' in option && option.isExpanded;
  const isTreeRow = option.kind === 'vault' || option.kind === 'folder' || (option.kind === 'page' && !option.context);

  return (
    <div
      role="option"
      aria-selected={isHighlighted}
      aria-expanded={expandKey ? isExpanded : undefined}
      className={`link-picker__option link-picker__option--${option.kind}`}
      style={{ paddingLeft: `calc(${depth} * 14px + 6px)` }}
      onMouseDown={(event) => event.preventDefault()}
      onMouseMove={onHover}
      onClick={() => onChoose(option)}
    >
      {isTreeRow && (
        <span
          className="link-picker__disclosure"
          data-expanded={isExpanded}
          aria-hidden={!expandKey}
          onClick={(event) => {
            if (!expandKey) return;
            event.stopPropagation();
            onToggle(expandKey);
          }}
        >
          {expandKey && <ChevronRightIcon />}
        </span>
      )}
      <span className="link-picker__icon">{icon}</span>
      <span className="link-picker__text">
        <span className="link-picker__title">{title}</span>
        {detail && <span className="link-picker__detail">{detail}</span>}
      </span>
    </div>
  );
}
