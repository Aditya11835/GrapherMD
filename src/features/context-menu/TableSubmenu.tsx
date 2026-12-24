// The Table submenu, shown when the menu opens inside a table: add rows and columns, align the
// column (checked when it has that alignment), and delete the row, column, or table.

import type { Editor } from '@tiptap/core';
import { Fragment, useRef, useState } from 'react';
import { tableActionGroups } from '../tables';
import { MenuItem } from './MenuItem';
import { useSubmenuPlacement } from './useSubmenuPlacement';

interface TableSubmenuProps {
  editor: Editor;
  anchorElement: HTMLElement;
  shouldFocusFirstItem: boolean;
  onChoose: (action: () => void) => void;
}

export function TableSubmenu({ editor, anchorElement, shouldFocusFirstItem, onChoose }: TableSubmenuProps) {
  const submenuRef = useRef<HTMLDivElement>(null);
  const position = useSubmenuPlacement(submenuRef, anchorElement, shouldFocusFirstItem);
  // Read once: the selection cannot change while the menu holds focus.
  const [actionGroups] = useState(() => tableActionGroups(editor));

  return (
    <div ref={submenuRef} className="context-menu context-menu--submenu" style={position} role="menu" aria-label="Table">
      {actionGroups.map((group, groupIndex) => (
        <Fragment key={group[0]?.label ?? groupIndex}>
          {groupIndex > 0 && <div role="separator" className="context-menu__separator" />}
          {group.map((action) => (
            <MenuItem key={action.label} label={action.label} shortcut={action.shortcut} isChecked={action.isChecked} isDisabled={action.isDisabled} onChoose={() => onChoose(action.run)} />
          ))}
        </Fragment>
      ))}
    </div>
  );
}
