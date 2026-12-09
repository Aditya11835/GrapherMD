// The link picker bubble: a field for a web address or page search, and a browsable list of vaults
// and pages. Choosing an option resolves the editor's request; it can also create a page.

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useOutsidePress } from '../../components';
import { isExternalHref } from '../../core/linkPaths';
import type { LinkPickerRequest } from '../editor';
import { notify } from '../notifications';
import { createPage, findVaultOfPath, usePagesByVaultId, useRegisteredVaults, vaultStore } from '../vault';
import { finishLinkPicker, useLinkPickerState } from './linkPickerStore';
import { buildPickerOptions, expandKeyOf, vaultExpandKey, type PickerOption } from './pickerOptions';
import { useExpandedKeys, usePickerPlacement } from './pickerHooks';
import { pickerKeyActions } from './pickerKeys';
import { PickerOptionRow } from './PickerOptionRow';
import './link-picker.css';

async function chooseOption(option: PickerOption, homeVaultRootPath: string | null): Promise<void> {
  if (option.kind === 'web') finishLinkPicker({ kind: 'web', href: option.href });
  if (option.kind === 'page') finishLinkPicker({ kind: 'page', filePath: option.page.path, title: option.page.title });
  if (option.kind === 'remove') finishLinkPicker('remove');
  if (option.kind !== 'create') return;
  const homeVault = vaultStore.getState().vaults.find((vault) => vault.rootPath === homeVaultRootPath);
  if (!homeVault) return;
  try {
    const createdPage = await createPage('', option.title, homeVault);
    finishLinkPicker({ kind: 'page', filePath: createdPage.path, title: createdPage.title });
  } catch (error) {
    notify(error instanceof Error ? error.message : 'The page could not be created.', 'error');
  }
}

const dismissPicker = () => finishLinkPicker(null);

function OpenLinkPicker({ request }: { request: LinkPickerRequest }) {
  const vaults = useRegisteredVaults();
  const pagesByVaultId = usePagesByVaultId();
  const [homeVault] = useState(() => findVaultOfPath(request.sourceFilePath) ?? vaultStore.getState().activeVault);
  const [query, setQuery] = useState(() => (request.currentHref && isExternalHref(request.currentHref) ? request.currentHref : request.initialQuery));
  const { expandedKeys, setExpanded, toggleExpanded } = useExpandedKeys(homeVault ? [vaultExpandKey(homeVault.id)] : []);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const pickerRef = useRef<HTMLDivElement>(null);

  const options = useMemo(
    () => buildPickerOptions({ vaults, pagesByVaultId, homeVault }, query, expandedKeys, request.currentHref !== null),
    [vaults, pagesByVaultId, homeVault, query, expandedKeys, request.currentHref],
  );
  const activeIndex = Math.max(0, Math.min(highlightedIndex, options.length - 1));
  const position = usePickerPlacement(pickerRef, request.anchorRect, options.length, activeIndex);
  useOutsidePress(pickerRef, dismissPicker);

  const choose = (option: PickerOption) => {
    const expandKey = option.kind === 'vault' || option.kind === 'folder' ? expandKeyOf(option) : null;
    if (expandKey) toggleExpanded(expandKey);
    else void chooseOption(option, homeVault?.rootPath ?? null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const isBrowsing = !query.trim();
    const keyAction = pickerKeyActions({ options, activeIndex, isBrowsing, highlight: setHighlightedIndex, choose, setExpanded, dismiss: dismissPicker })[event.key];
    if (!keyAction) return;
    event.preventDefault();
    keyAction();
  };

  return (
    <div ref={pickerRef} className="link-picker" style={position} role="dialog" aria-label="Add a link">
      <input
        className="link-picker__input"
        autoFocus
        value={query}
        placeholder="Paste a web address, or search pages"
        aria-label="Web address or page name"
        aria-autocomplete="list"
        onChange={(event) => {
          setQuery(event.target.value);
          setHighlightedIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />
      <div className="link-picker__options" role="listbox" aria-label={query.trim() ? 'Matching pages' : 'All pages'}>
        {options.length === 0 && <p className="link-picker__empty">No pages yet. Type a web address, or a name to create a page.</p>}
        {options.map((option, index) => (
          <PickerOptionRow
            key={option.key}
            option={option}
            isHighlighted={index === activeIndex}
            onChoose={choose}
            onToggle={toggleExpanded}
            onHover={() => index !== activeIndex && setHighlightedIndex(index)}
          />
        ))}
      </div>
    </div>
  );
}

export function LinkPicker() {
  const { request, requestId } = useLinkPickerState();
  if (!request) return null;
  return <OpenLinkPicker key={requestId} request={request} />;
}
